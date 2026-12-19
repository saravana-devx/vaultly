// Package agentrun lets people use the report agent (agents/db-report-bot) from the web app. The agent
// asks, the person decides here, and an approval's token goes straight from the engine to the agent:
// the browser never gets it, and the agent never gets the person's session.
package agentrun

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"

	"vaultly/internal/agenttoken"
	"vaultly/internal/apperr"
	"vaultly/internal/dynamic"
	"vaultly/internal/principal"
	"vaultly/internal/secret"
)

const (
	agentName = "db-report-bot"

	// Where the agent expects its secret: SECRETS in agents/db-report-bot/src/config.ts.
	sampleEnv  = "dev"
	samplePath = "/agents"

	// The dynamic secret used in place of the stored one, when the project has it.
	sampleName  = "reports-db"
	sampleGrant = "GRANT reports_read TO {{name}}"
	sampleTTL   = 60
	sampleMax   = 300

	runTimeout    = 50 * time.Second
	statusTimeout = 2 * time.Second
)

type Tokens interface {
	Issue(ctx context.Context, a principal.Actor, req *agenttoken.IssueRequest) (*agenttoken.Issued, error)
	Revoke(ctx context.Context, a principal.Actor, id uuid.UUID) error
}

type Secrets interface {
	List(ctx context.Context, a principal.Actor, projectID uuid.UUID, q secret.Query) (*secret.Listing, error)
}

type Dynamics interface {
	Find(ctx context.Context, a principal.Actor, projectID uuid.UUID, env, name string) (uuid.UUID, error)
	Create(ctx context.Context, a principal.Actor, projectID uuid.UUID, req *dynamic.CreateRequest) (*dynamic.Created, error)
}

type Service struct {
	url       string
	sampleURL string
	tokens    Tokens
	secrets   Secrets
	dynamics  Dynamics
	http      *http.Client
}

func NewService(url, sampleURL string, tokens Tokens, secrets Secrets, dynamics Dynamics) *Service {
	return &Service{url: url, sampleURL: sampleURL, tokens: tokens, secrets: secrets, dynamics: dynamics, http: &http.Client{Timeout: runTimeout}}
}

func (s *Service) Status(ctx context.Context) StatusResponse {
	if s.url == "" {
		return StatusResponse{}
	}
	ctx, cancel := context.WithTimeout(ctx, statusTimeout)
	defer cancel()
	var health struct{ Ready bool }
	if err := s.call(ctx, http.MethodGet, "/health", nil, &health); err != nil {
		return StatusResponse{}
	}
	return StatusResponse{Enabled: health.Ready, Sample: s.sampleURL != ""}
}

// agentRun is a run as the agent describes it.
type agentRun struct {
	ID       uuid.UUID
	Status   string
	Question string
	Request  *struct{ SecretName, Environment, Path, Reason string }
	Answer   string
	Report   *Report
	Error    string
}

func (r *agentRun) view() *Run {
	out := &Run{ID: r.ID, Status: r.Status, Question: r.Question, Answer: r.Answer, Report: r.Report, Error: r.Error}
	if q := r.Request; q != nil {
		out.Request = &AccessRequest{SecretName: q.SecretName, Environment: q.Environment, Path: q.Path, Reason: q.Reason}
	}
	return out
}

// Start asks the agent a question. It answers, or stops at a request for access to a secret, which is
// looked up in the given project as the person, so they see only what they may see.
func (s *Service) Start(ctx context.Context, a principal.Actor, req *StartRequest) (*Run, error) {
	question := strings.TrimSpace(req.Question)
	if utf8.RuneCountInString(question) < 3 {
		return nil, ErrQuestionShort
	}
	projectID, err := uuid.Parse(req.ProjectID)
	if err != nil {
		return nil, ErrRunNotFound
	}
	// Before the agent, so a wrong project costs no AI call.
	listing, err := s.secrets.List(ctx, a, projectID, secret.Query{Env: sampleEnv, Path: samplePath})
	if err != nil {
		return nil, err
	}
	var run agentRun
	if err := s.call(ctx, http.MethodPost, "/runs", map[string]any{"owner": a.UserID, "question": question}, &run); err != nil {
		return nil, err
	}
	out := run.view()
	if q := out.Request; q != nil {
		id, err := s.dynamics.Find(ctx, a, projectID, q.Environment, sampleName)
		if err == nil {
			q.DynamicID = id.String()
			return out, nil
		}
		if _, known := apperr.As(err); !known {
			return nil, err
		}
		if q.Environment != sampleEnv || q.Path != samplePath {
			if listing, err = s.secrets.List(ctx, a, projectID, secret.Query{Env: q.Environment, Path: q.Path}); err != nil {
				return nil, err
			}
		}
		for _, sec := range listing.Secrets {
			if sec.Key == q.SecretName {
				q.SecretID = sec.ID.String()
			}
		}
	}
	return out, nil
}

// Approve creates a single-use token as the person and hands it to the agent, which finishes the report.
func (s *Service) Approve(ctx context.Context, a principal.Actor, id uuid.UUID, req *ApproveRequest) (*Run, error) {
	if s.url == "" {
		return nil, ErrOff
	}
	tok, err := s.tokens.Issue(ctx, a, &agenttoken.IssueRequest{TargetID: req.TargetID, AgentName: agentName, Environment: req.Environment, Reason: req.Reason})
	if err != nil {
		return nil, err
	}
	grant := map[string]string{"token": tok.Token, "secretId": req.SecretID, "dynamicId": req.DynamicID, "environment": req.Environment}
	var run agentRun
	if err := s.call(ctx, http.MethodPost, "/runs/"+id.String()+"/resume", map[string]any{"owner": a.UserID, "grant": grant}, &run); err != nil {
		// The agent may never have got the token: don't leave one lying around. One that was used can't
		// be revoked, and that is fine.
		rctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
		defer cancel()
		_ = s.tokens.Revoke(rctx, a, tok.ID)
		return nil, err
	}
	return run.view(), nil
}

func (s *Service) Deny(ctx context.Context, a principal.Actor, id uuid.UUID) (*Run, error) {
	var run agentRun
	if err := s.call(ctx, http.MethodPost, "/runs/"+id.String()+"/resume", map[string]any{"owner": a.UserID}, &run); err != nil {
		return nil, err
	}
	return run.view(), nil
}

// Reuse has the agent try its old token and login again, to show that both are refused.
func (s *Service) Reuse(ctx context.Context, a principal.Actor, id uuid.UUID) (*ReuseResult, error) {
	out := &ReuseResult{}
	err := s.call(ctx, http.MethodPost, "/runs/"+id.String()+"/reuse", map[string]any{"owner": a.UserID}, out)
	if err != nil {
		return nil, err
	}
	return out, nil
}

// AddSample sets up the sample database as a dynamic secret, as the person, who must be an admin.
func (s *Service) AddSample(ctx context.Context, a principal.Actor, req *SampleRequest) (*SampleResult, error) {
	projectID, err := uuid.Parse(req.ProjectID)
	if err != nil || s.sampleURL == "" {
		return nil, ErrOff
	}
	made, err := s.dynamics.Create(ctx, a, projectID, &dynamic.CreateRequest{Name: sampleName, Env: sampleEnv, AdminURL: s.sampleURL,
		Grants: []string{sampleGrant}, DefaultTTL: sampleTTL, MaxTTL: sampleMax})
	if errors.Is(err, dynamic.ErrNameTaken) {
		id, err := s.dynamics.Find(ctx, a, projectID, sampleEnv, sampleName)
		return &SampleResult{DynamicID: id}, err
	}
	if err != nil {
		return nil, err
	}
	return &SampleResult{DynamicID: made.ID}, nil
}

// call talks to the agent. Its errors are logged without the request, which can hold a token.
func (s *Service) call(ctx context.Context, method, path string, body, out any) error {
	if s.url == "" {
		return ErrOff
	}
	raw, err := json.Marshal(body)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, method, s.url+path, bytes.NewReader(raw))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	res, err := s.http.Do(req)
	if err != nil {
		log.Printf("report agent: %v", err)
		return ErrUnreachable
	}
	defer res.Body.Close()
	switch res.StatusCode {
	case http.StatusOK:
		if err := json.NewDecoder(http.MaxBytesReader(nil, res.Body, 4<<20)).Decode(out); err != nil {
			return fmt.Errorf("report agent: unreadable answer: %w", err)
		}
		return nil
	case http.StatusNotFound:
		return ErrRunNotFound
	case http.StatusConflict:
		return ErrNotWaiting
	}
	log.Printf("report agent: %s answered %d", path, res.StatusCode)
	return ErrUnreachable
}
