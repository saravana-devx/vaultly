// Package agenttoken lets a human hand one secret to an AI agent's code, once, for a few minutes.
// The token is for the code around the model: neither it nor the secret may reach the model itself
// (agents/db-report-bot shows how).
package agenttoken

import (
	"context"
	"crypto/subtle"
	"log"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"

	"vaultly/internal/access"
	"vaultly/internal/apperr"
	"vaultly/internal/audit"
	"vaultly/internal/crypto"
	"vaultly/internal/dynamic"
	"vaultly/internal/principal"
	"vaultly/internal/tokenutil"
)

const (
	defaultTTL = 2 * time.Minute
	// loginTTL ends a temporary login by itself when the agent never says it is done. It is the
	// shortest lease a dynamic secret allows.
	loginTTL = time.Minute
	// keepFor is how long a dead token stays, so that using it again is still recognised and audited.
	keepFor = 7 * 24 * time.Hour
)

var agentNameRe = regexp.MustCompile(`^[a-z0-9][a-z0-9-]*$`)

type TokenRepository interface {
	Target(ctx context.Context, id uuid.UUID, temporary bool) (*Target, error)
	Create(ctx context.Context, n New) (uuid.UUID, error)
	ByID(ctx context.Context, id uuid.UUID) (*Record, error)
	ByHash(ctx context.Context, hash []byte) (*Record, error)
	Use(ctx context.Context, id uuid.UUID, accept func(*Record) error) error
	SetLease(ctx context.Context, id uuid.UUID, lease *uuid.UUID) error
	Revoke(ctx context.Context, id uuid.UUID, now time.Time) (bool, error)
	DeleteExpiredBefore(ctx context.Context, t time.Time) error
}

// ProjectKeys hands out a project's data key; *keystore.Service implements it.
type ProjectKeys interface {
	ProjectKey(ctx context.Context, projectID uuid.UUID) ([]byte, error)
}

// Logins makes and deletes database logins for agents; *dynamic.Service implements it.
type Logins interface {
	LeaseForAgent(ctx context.Context, projectID, id uuid.UUID, agent string, ttl time.Duration) (*dynamic.Lease, error)
	EndLease(ctx context.Context, leaseID uuid.UUID) error
}

type Service struct {
	repo   TokenRepository
	access *access.Service
	keys   ProjectKeys
	logins Logins
	audit  *audit.Service
	now    func() time.Time
}

func NewService(repo TokenRepository, access *access.Service, keys ProjectKeys, logins Logins, audit *audit.Service) *Service {
	return &Service{repo: repo, access: access, keys: keys, logins: logins, audit: audit, now: time.Now}
}

// Issue creates a token for one secret, or for one login to be made from a dynamic secret. The caller must be a signed-in person who may write in that
// environment: handing a secret to an agent is more than reading it.
func (s *Service) Issue(ctx context.Context, a principal.Actor, req *IssueRequest) (*Issued, error) {
	if a.ViaPAT || a.IsToken() {
		return nil, ErrNeedSession // a script must not be able to approve an agent
	}
	if !agentNameRe.MatchString(req.AgentName) {
		return nil, ErrInvalidAgentName
	}
	reason := strings.TrimSpace(req.Reason)
	if reason == "" {
		return nil, ErrReasonRequired
	}
	targetID, temporary, err := req.parse()
	if err != nil {
		return nil, err
	}
	t, err := s.repo.Target(ctx, targetID, temporary)
	if err != nil {
		return nil, err
	}
	if err := s.need(ctx, a, t, ErrSecretNotFound); err != nil {
		return nil, err
	}
	if req.Environment != t.Env {
		return nil, ErrWrongEnvironment
	}
	ttl := defaultTTL
	if req.TTLSeconds > 0 {
		ttl = time.Duration(req.TTLSeconds) * time.Second
	}
	raw, hash := tokenutil.New(tokenutil.PrefixAgent)
	expires := s.now().Add(ttl).UTC()
	id, err := s.repo.Create(ctx, New{Hash: hash, AgentName: req.AgentName, Target: t, ExpiresAt: expires, CreatedBy: a.UserID})
	if err != nil {
		return nil, err
	}
	s.audit.Record(ctx, a, t.OrgID, &t.ProjectID, "agent.issue", t.resource(), map[string]any{
		"agent_name": req.AgentName, "reason": reason, "env": t.Env, "agent_token": id.String(), "ttl_seconds": int(ttl.Seconds())})
	return &Issued{ID: id, Token: raw, AgentName: req.AgentName, Environment: t.Env, ExpiresAt: expires}, nil
}

// need checks the caller's role in the secret's environment. Someone outside the workspace gets
// hidden, the same answer as for an id that does not exist.
func (s *Service) need(ctx context.Context, a principal.Actor, t *Target, hidden error) error {
	p, err := s.access.Project(ctx, a.UserID, t.ProjectID, access.RoleViewer)
	if ae, ok := apperr.As(err); ok && ae.Kind == apperr.KindNotFound {
		return hidden
	}
	if err != nil {
		return err
	}
	return s.access.NeedEnv(ctx, p, a.UserID, t.Env, access.RoleDeveloper)
}

func (s *Service) Revoke(ctx context.Context, a principal.Actor, id uuid.UUID) error {
	t, err := s.repo.ByID(ctx, id)
	if err != nil {
		return err
	}
	if err := s.need(ctx, a, &t.Target, ErrNotFound); err != nil {
		return err
	}
	ok, err := s.repo.Revoke(ctx, id, s.now())
	if err != nil {
		return err
	}
	if !ok {
		return ErrNotActive
	}
	s.audit.Record(ctx, a, t.OrgID, &t.ProjectID, "agent.revoke", t.resource(), map[string]any{
		"agent_name": t.AgentName, "reason": "revoked_by_user", "env": t.Environment, "agent_token": id.String()})
	return nil
}

// Fetch trades a token for its secret, once. The value is returned as stored: references such as
// ${DB_PASSWORD} are not expanded, because they would reach secrets nobody approved.
func (s *Service) Fetch(ctx context.Context, raw, ip string, req *FetchRequest) (*Fetched, error) {
	if !strings.HasPrefix(raw, tokenutil.PrefixAgent) {
		return nil, ErrInvalidToken
	}
	targetID, temporary, err := req.parse()
	if err != nil {
		return nil, err
	}
	hash := tokenutil.Hash(raw)
	t, err := s.byHash(ctx, hash, ip)
	if err != nil {
		return nil, err
	}
	check := func(t *Record) error { return s.check(t, targetID, temporary, req.Environment) }
	var out *Fetched
	if err = check(t); err == nil {
		// Before the transaction: the key lookup may need its own database connection.
		var dek []byte
		if !temporary {
			if dek, err = s.keys.ProjectKey(ctx, t.ProjectID); err != nil {
				return nil, err
			}
		}
		err = s.repo.Use(ctx, t.TokenID, func(locked *Record) error {
			// Again, now that nobody else can change it.
			if err := check(locked); err != nil || temporary {
				return err
			}
			value, err := crypto.Decrypt(dek, locked.Ciphertext, []byte(locked.ProjectID.String()))
			if err != nil {
				return err
			}
			out = &Fetched{Key: locked.Key, Environment: locked.Env, Value: string(value)}
			return nil
		})
	}
	if err == nil && temporary {
		// After the token is spent: a failure here costs a new approval, never a second login.
		out, err = s.login(ctx, t)
	}
	if reason, denied := denyReasons[err]; denied {
		s.publish(ctx, t, ip, "agent.deny", reason)
	}
	if err != nil {
		return nil, err
	}
	s.publish(ctx, t, ip, "agent.use", "approved")
	return out, nil
}

func (s *Service) byHash(ctx context.Context, hash []byte, ip string) (*Record, error) {
	t, err := s.repo.ByHash(ctx, hash)
	if err == nil && subtle.ConstantTimeCompare(t.Hash, hash) != 1 {
		err = ErrInvalidToken
	}
	if err == ErrInvalidToken {
		log.Printf("agent token: unknown token from %s", ip) // belongs to no workspace, so to no audit log
	}
	if err != nil {
		return nil, err
	}
	return t, nil
}

// login makes a database login that exists only for this agent and this use.
func (s *Service) login(ctx context.Context, t *Record) (*Fetched, error) {
	l, err := s.logins.LeaseForAgent(ctx, t.ProjectID, t.ID, t.AgentName, loginTTL)
	if err != nil {
		log.Printf("agent token: create login: %v", err)
		return nil, ErrLoginFailed
	}
	if err := s.repo.SetLease(ctx, t.TokenID, &l.ID); err != nil {
		_ = s.logins.EndLease(context.WithoutCancel(ctx), l.ID) // nobody could end it early otherwise
		return nil, err
	}
	return &Fetched{Key: t.Key, Environment: t.Env, Value: l.URL, Temporary: true, ExpiresAt: &l.ExpiresAt}, nil
}

// Done deletes the login a token was traded for. The spent token is all an agent needs: deleting its
// own login is the only thing left that the token can do.
func (s *Service) Done(ctx context.Context, raw, ip string) (*Done, error) {
	if !strings.HasPrefix(raw, tokenutil.PrefixAgent) {
		return nil, ErrInvalidToken
	}
	t, err := s.byHash(ctx, tokenutil.Hash(raw), ip)
	if err != nil {
		return nil, err
	}
	if t.LeaseID == nil {
		return &Done{}, nil
	}
	if err := s.logins.EndLease(ctx, *t.LeaseID); err != nil {
		log.Printf("agent token: delete login: %v", err) // the janitor deletes it once it has expired
		return nil, ErrLoginNotEnded
	}
	if err := s.repo.SetLease(ctx, t.TokenID, nil); err != nil {
		return nil, err
	}
	s.publish(ctx, t, ip, "agent.done", "login_deleted")
	return &Done{Ended: true}, nil
}

func (s *Service) check(t *Record, targetID uuid.UUID, temporary bool, env string) error {
	now := s.now()
	switch {
	case t.RevokedAt != nil:
		return ErrTokenRevoked
	case t.UsedAt != nil:
		return ErrTokenUsed
	case !now.Before(t.ExpiresAt):
		return ErrTokenExpired
	case targetID != t.ID || temporary != t.Temporary || env != t.Environment || t.Environment != t.Env:
		return ErrWrongScope
	case t.SecretExpiresAt != nil && !now.Before(*t.SecretExpiresAt):
		return ErrSecretExpired
	}
	return nil
}

// publish records what an agent did. There is no signed-in user on this route.
func (s *Service) publish(ctx context.Context, t *Record, ip, action, reason string) {
	s.audit.Publish(ctx, audit.Event{OrgID: t.OrgID, ProjectID: &t.ProjectID, ActorType: "agent", ActorID: t.TokenID.String(), ActorLabel: "agent:" + t.AgentName,
		Action: action, Resource: t.resource(), IP: ip,
		Metadata: map[string]any{"agent_name": t.AgentName, "reason": reason, "env": t.Environment, "agent_token": t.TokenID.String()}})
}

// Prune is a janitor job.
func (s *Service) Prune(ctx context.Context) {
	if err := s.repo.DeleteExpiredBefore(ctx, s.now().Add(-keepFor)); err != nil && ctx.Err() == nil {
		log.Printf("agent token: prune: %v", err)
	}
}
