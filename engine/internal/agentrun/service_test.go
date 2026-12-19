package agentrun

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/google/uuid"

	"vaultly/internal/agenttoken"
	"vaultly/internal/dynamic"
	"vaultly/internal/principal"
	"vaultly/internal/secret"
)

const rawToken = "vat_the-raw-token-that-must-stay-inside"

var (
	ctx     = context.Background()
	person  = principal.Actor{UserID: uuid.New()}
	project = uuid.New()
	runID   = uuid.New()
	stored  = uuid.New()
	login   = uuid.New()
)

type fakeTokens struct {
	issued  *agenttoken.IssueRequest
	revoked uuid.UUID
	err     error
	id      uuid.UUID
}

func (f *fakeTokens) Issue(_ context.Context, _ principal.Actor, req *agenttoken.IssueRequest) (*agenttoken.Issued, error) {
	if f.err != nil {
		return nil, f.err
	}
	f.issued, f.id = req, uuid.New()
	return &agenttoken.Issued{ID: f.id, Token: rawToken}, nil
}

func (f *fakeTokens) Revoke(_ context.Context, _ principal.Actor, id uuid.UUID) error {
	f.revoked = id
	return nil
}

type fakeSecrets struct {
	keys []string
	err  error
}

func (f *fakeSecrets) List(_ context.Context, _ principal.Actor, _ uuid.UUID, q secret.Query) (*secret.Listing, error) {
	out := &secret.Listing{}
	if q.Env == "dev" && q.Path == "/agents" {
		for _, k := range f.keys {
			out.Secrets = append(out.Secrets, secret.Secret{ID: stored, Key: k})
		}
	}
	return out, f.err
}

type fakeDynamics struct {
	id      uuid.UUID // Nil = the project has none
	findErr error
	created *dynamic.CreateRequest
	makeErr error
}

func (f *fakeDynamics) Find(context.Context, principal.Actor, uuid.UUID, string, string) (uuid.UUID, error) {
	if f.findErr != nil {
		return uuid.Nil, f.findErr
	}
	if f.id == uuid.Nil {
		return uuid.Nil, dynamic.ErrTokenNotFound
	}
	return f.id, nil
}

func (f *fakeDynamics) Create(_ context.Context, _ principal.Actor, _ uuid.UUID, req *dynamic.CreateRequest) (*dynamic.Created, error) {
	f.created = req
	return &dynamic.Created{ID: login}, f.makeErr
}

// agent is a stand-in for the agent service that keeps what it was sent.
type agent struct {
	status int
	answer string
	path   string
	body   string
}

func setup(t *testing.T, ag *agent) (*Service, *fakeTokens, *fakeSecrets, *fakeDynamics) {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		b, _ := io.ReadAll(r.Body)
		ag.path, ag.body = r.URL.Path, string(b)
		if ag.status != 0 {
			w.WriteHeader(ag.status)
		}
		_, _ = io.WriteString(w, ag.answer)
	}))
	t.Cleanup(srv.Close)
	tokens, secrets, dynamics := &fakeTokens{}, &fakeSecrets{keys: []string{"OTHER", "REPORTS_DB_URL"}}, &fakeDynamics{}
	return NewService(srv.URL, "postgres://sample", tokens, secrets, dynamics), tokens, secrets, dynamics
}

func waiting() *agent {
	return &agent{answer: `{"id":"` + runID.String() + `","status":"waiting","question":"q","request":{"secretName":"REPORTS_DB_URL","environment":"dev","path":"/agents","reason":"monthly revenue"}}`}
}

func done() *agent {
	return &agent{answer: `{"id":"` + runID.String() + `","status":"done","question":"q","answer":"42 orders","report":{"name":"monthly_revenue","rows":[{"month":"2026-11","orders":42,"a_last":1}]}}`}
}

var approve = &ApproveRequest{TargetID: agenttoken.TargetID{SecretID: stored.String()}, Environment: "dev", Reason: "monthly revenue"}

func TestStartFindsTheSecret(t *testing.T) {
	ag := waiting()
	svc, tokens, secrets, dynamics := setup(t, ag)
	req := &StartRequest{ProjectID: project.String(), Question: " monthly revenue "}
	run, err := svc.Start(ctx, person, req)
	if err != nil || run.Status != "waiting" || run.Request.SecretID != stored.String() || run.Request.Reason != "monthly revenue" {
		t.Fatalf("got %+v, %v", run, err)
	}
	if !strings.Contains(ag.body, person.UserID.String()) || tokens.issued != nil {
		t.Errorf("sent %s, issued %v", ag.body, tokens.issued)
	}
	dynamics.id = login
	if run, err = svc.Start(ctx, person, req); err != nil || run.Request.DynamicID != login.String() || run.Request.SecretID != "" {
		t.Errorf("a login of its own comes first: got %+v, %v", run, err)
	}
	dynamics.findErr = errors.New("database down")
	if _, err = svc.Start(ctx, person, req); err == nil {
		t.Error("a failed lookup must not fall back to the stored secret")
	}
	dynamics.id, dynamics.findErr = uuid.Nil, nil
	secrets.keys = nil
	if run, err = svc.Start(ctx, person, req); err != nil || run.Request.SecretID != "" {
		t.Errorf("missing secret: got %+v, %v", run, err)
	}
	// Someone who may not see the project costs no AI call.
	ag.path, secrets.err = "", errors.New("forbidden")
	if _, err := svc.Start(ctx, person, req); err == nil || ag.path != "" {
		t.Errorf("got %v after calling %q", err, ag.path)
	}
}

func TestApproveKeepsTheTokenInside(t *testing.T) {
	var logs bytes.Buffer
	log.SetOutput(&logs)
	defer log.SetOutput(io.Discard)
	ag := done()
	svc, tokens, _, _ := setup(t, ag)
	run, err := svc.Approve(ctx, person, runID, approve)
	if err != nil || run.Answer != "42 orders" {
		t.Fatalf("got %+v, %v", run, err)
	}
	if tokens.issued.SecretID != approve.SecretID || tokens.issued.AgentName != "db-report-bot" || tokens.issued.Reason != "monthly revenue" {
		t.Errorf("issued %+v", tokens.issued)
	}
	if !strings.Contains(ag.body, rawToken) || ag.path != "/runs/"+runID.String()+"/resume" {
		t.Error("the agent must get the token")
	}
	out, _ := json.Marshal(run)
	if strings.Contains(string(out)+logs.String(), rawToken) {
		t.Error("the token is in the answer or the log")
	}
	if !strings.Contains(string(out), `{"month":"2026-11","orders":42,"a_last":1}`) {
		t.Errorf("column order lost: %s", out)
	}
	if tokens.revoked != uuid.Nil {
		t.Error("revoked a token that was delivered")
	}
}

func TestApproveFailures(t *testing.T) {
	var logs bytes.Buffer
	log.SetOutput(&logs)
	defer log.SetOutput(io.Discard)
	for status, want := range map[int]error{404: ErrRunNotFound, 409: ErrNotWaiting, 500: ErrUnreachable} {
		svc, tokens, _, _ := setup(t, &agent{status: status, answer: `{}`})
		if _, err := svc.Approve(ctx, person, runID, approve); !errors.Is(err, want) {
			t.Errorf("%d: got %v", status, err)
		}
		if tokens.revoked != tokens.id {
			t.Errorf("%d: the undelivered token was left active", status)
		}
	}
	ag := done()
	svc, tokens, _, _ := setup(t, ag)
	tokens.err = errors.New("requires developer role")
	if _, err := svc.Approve(ctx, person, runID, approve); err == nil || ag.path != "" {
		t.Errorf("got %v after calling %q", err, ag.path)
	}
	if strings.Contains(logs.String(), rawToken) {
		t.Error("the token is in the log")
	}
}

func TestDenySendsNoToken(t *testing.T) {
	ag := &agent{answer: `{"id":"` + runID.String() + `","status":"done","answer":"not granted"}`}
	svc, tokens, _, _ := setup(t, ag)
	if run, err := svc.Deny(ctx, person, runID); err != nil || run.Answer != "not granted" {
		t.Fatalf("got %+v, %v", run, err)
	}
	if tokens.issued != nil || strings.Contains(ag.body, "grant") {
		t.Errorf("sent %s", ag.body)
	}
}

func TestStatusAndSample(t *testing.T) {
	svc, _, _, dynamics := setup(t, &agent{answer: `{"ready":true}`})
	if got := svc.Status(ctx); !got.Enabled || !got.Sample {
		t.Errorf("got %+v", got)
	}
	if got := NewService("", "", nil, nil, nil).Status(ctx); got.Enabled {
		t.Error("enabled without an agent")
	}
	if got := NewService("http://127.0.0.1:1", "", nil, nil, nil).Status(ctx); got.Enabled {
		t.Error("enabled with an agent that is down")
	}
	req := &SampleRequest{ProjectID: project.String()}
	if out, err := svc.AddSample(ctx, person, req); err != nil || out.DynamicID != login || dynamics.created.AdminURL != "postgres://sample" || dynamics.created.DefaultTTL != 60 {
		t.Errorf("got %+v, %v, created %+v", out, err, dynamics.created)
	}
	// already there: use it
	dynamics.makeErr, dynamics.id = dynamic.ErrNameTaken, stored
	if out, err := svc.AddSample(ctx, person, req); err != nil || out.DynamicID != stored {
		t.Errorf("got %+v, %v", out, err)
	}
	dynamics.makeErr = errors.New("requires admin role")
	if _, err := svc.AddSample(ctx, person, req); err == nil {
		t.Error("want an error")
	}
}
