package agenttoken

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"sync"
	"testing"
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

const secretValue = "postgres://reader:hunter2@db/reports"

var (
	ctx   = context.Background()
	human = principal.Actor{UserID: uuid.New(), Email: "lily@example.com"}
	dek   = []byte("0123456789abcdef0123456789abcdef")
)

// memRepo keeps tokens in memory. The mutex in Use stands in for the row lock.
type memRepo struct {
	mu     sync.Mutex
	target Target
	secExp *time.Time
	ct     []byte
	tokens map[uuid.UUID]*Record
	useErr error

	leaseErr error
}

func (r *memRepo) Target(_ context.Context, id uuid.UUID, temporary bool) (*Target, error) {
	if id != r.target.ID || temporary != r.target.Temporary {
		return nil, ErrSecretNotFound
	}
	t := r.target
	return &t, nil
}

func (r *memRepo) Create(_ context.Context, n New) (uuid.UUID, error) {
	id := uuid.New()
	r.tokens[id] = &Record{Target: *n.Target, TokenID: id, Hash: n.Hash, AgentName: n.AgentName, Environment: n.Target.Env, ExpiresAt: n.ExpiresAt}
	return id, nil
}

func (r *memRepo) find(match func(*Record) bool, missing error) (*Record, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	for _, t := range r.tokens {
		if match(t) {
			c := *t
			c.Target, c.SecretExpiresAt, c.Ciphertext = r.target, r.secExp, r.ct
			return &c, nil
		}
	}
	return nil, missing
}

func (r *memRepo) ByID(_ context.Context, id uuid.UUID) (*Record, error) {
	return r.find(func(t *Record) bool { return t.TokenID == id }, ErrNotFound)
}

func (r *memRepo) ByHash(_ context.Context, h []byte) (*Record, error) {
	return r.find(func(t *Record) bool { return string(t.Hash) == string(h) }, ErrInvalidToken)
}

func (r *memRepo) Use(_ context.Context, id uuid.UUID, accept func(*Record) error) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	c := *r.tokens[id]
	c.Target, c.SecretExpiresAt, c.Ciphertext = r.target, r.secExp, r.ct
	if err := accept(&c); err != nil {
		return err
	}
	if r.useErr != nil {
		return r.useErr
	}
	now := time.Now()
	r.tokens[id].UsedAt = &now
	return nil
}

func (r *memRepo) Revoke(_ context.Context, id uuid.UUID, now time.Time) (bool, error) {
	t := r.tokens[id]
	if t.RevokedAt != nil || t.UsedAt != nil || !now.Before(t.ExpiresAt) {
		return false, nil
	}
	t.RevokedAt = &now
	return true, nil
}

func (r *memRepo) SetLease(_ context.Context, id uuid.UUID, lease *uuid.UUID) error {
	if r.leaseErr != nil {
		return r.leaseErr
	}
	r.tokens[id].LeaseID = lease
	return nil
}

// memLogins stands in for the database that logins are made in.
type memLogins struct {
	live     map[uuid.UUID]bool
	made     int
	ttl      time.Duration
	failMake error
	failEnd  error
}

func (l *memLogins) LeaseForAgent(_ context.Context, _, _ uuid.UUID, _ string, ttl time.Duration) (*dynamic.Lease, error) {
	if l.failMake != nil {
		return nil, l.failMake
	}
	id := uuid.New()
	l.live[id], l.ttl = true, ttl
	l.made++
	return &dynamic.Lease{ID: id, URL: secretValue, ExpiresAt: time.Now().Add(ttl)}, nil
}

func (l *memLogins) EndLease(_ context.Context, id uuid.UUID) error {
	if l.failEnd == nil {
		delete(l.live, id)
	}
	return l.failEnd
}

func (r *memRepo) DeleteExpiredBefore(context.Context, time.Time) error { return nil }

type roles struct {
	access.Repository
	role string // "" = not a member
}

func (r roles) ProjectWithRole(_ context.Context, _, id uuid.UUID) (*access.Project, error) {
	if r.role == "" {
		return nil, access.ErrNotFound
	}
	return &access.Project{ID: id, Role: r.role}, nil
}

func (roles) EnvOverride(context.Context, uuid.UUID, uuid.UUID, string) (string, bool, error) {
	return "", false, nil
}

type plainNames struct{}

func (plainNames) OpenName(_, s string) string { return s }

type oneKey struct{}

func (oneKey) ProjectKey(context.Context, uuid.UUID) ([]byte, error) { return dek, nil }

type fixture struct {
	*Service
	repo   *memRepo
	logins *memLogins
	clock  time.Time
	events []audit.Event
}

func setup(t *testing.T, role string) *fixture {
	t.Helper()
	f := &fixture{clock: time.Now(), logins: &memLogins{live: map[uuid.UUID]bool{}}, repo: &memRepo{tokens: map[uuid.UUID]*Record{},
		target: Target{ID: uuid.New(), ProjectID: uuid.New(), OrgID: uuid.New(), Env: "dev", Path: "/agents", Key: "REPORTS_DB_URL"}}}
	var err error
	if f.repo.ct, err = crypto.Encrypt(dek, []byte(secretValue), []byte(f.repo.target.ProjectID.String())); err != nil {
		t.Fatal(err)
	}
	log := audit.New(nil, nil, "") // in memory: subscribers see every event
	var mu sync.Mutex
	log.Subscribe(func(e audit.Event) {
		mu.Lock()
		defer mu.Unlock()
		f.events = append(f.events, e)
	})
	f.Service = NewService(f.repo, access.NewService(roles{role: role}, plainNames{}), oneKey{}, f.logins, log)
	f.now = func() time.Time { return f.clock }
	return f
}

func (f *fixture) target() TargetID {
	if id := f.repo.target.ID.String(); f.repo.target.Temporary {
		return TargetID{DynamicID: id}
	} else {
		return TargetID{SecretID: id}
	}
}

func (f *fixture) request() *IssueRequest {
	return &IssueRequest{TargetID: f.target(), AgentName: "db-report-bot", Environment: "dev", Reason: "monthly revenue"}
}

func (f *fixture) issue(t *testing.T) *Issued {
	t.Helper()
	out, err := f.Issue(ctx, human, f.request())
	if err != nil {
		t.Fatal(err)
	}
	return out
}

func (f *fixture) fetch(token string) (*Fetched, error) {
	return f.Fetch(ctx, token, "10.0.0.1", &FetchRequest{TargetID: f.target(), Environment: "dev"})
}

// expectEvents checks the audit trail as "action:reason", and that no value or token is in it.
func (f *fixture) expectEvents(t *testing.T, token string, want ...string) {
	t.Helper()
	got := []string{}
	for _, e := range f.events {
		reason, _ := e.Metadata["reason"].(string)
		got = append(got, e.Action+":"+reason)
		if e.Metadata["agent_name"] != "db-report-bot" || e.Resource != f.repo.target.resource() {
			t.Errorf("incomplete event: %+v", e)
		}
	}
	if strings.Join(got, " ") != strings.Join(want, " ") {
		t.Errorf("audit = %v, want %v", got, want)
	}
	raw, _ := json.Marshal(f.events)
	if s := string(raw); strings.Contains(s, "hunter2") || strings.Contains(s, token) {
		t.Error("the audit log holds the secret or the token")
	}
}

func TestValidUse(t *testing.T) {
	f := setup(t, access.RoleDeveloper)
	tok := f.issue(t)
	if !strings.HasPrefix(tok.Token, tokenutil.PrefixAgent) || !tok.ExpiresAt.Equal(f.clock.Add(2*time.Minute)) {
		t.Errorf("issued %+v", tok)
	}
	stored := f.repo.tokens[tok.ID]
	if string(stored.Hash) != string(tokenutil.Hash(tok.Token)) || strings.Contains(string(stored.Hash), tok.Token) {
		t.Error("only the hash may be stored")
	}
	got, err := f.fetch(tok.Token)
	if err != nil || got.Value != secretValue || got.Key != "REPORTS_DB_URL" {
		t.Fatalf("got %+v, %v", got, err)
	}
	f.expectEvents(t, tok.Token, "agent.issue:monthly revenue", "agent.use:approved")
}

func TestDenied(t *testing.T) {
	other := uuid.NewString()
	for name, tc := range map[string]struct {
		prepare     func(*testing.T, *fixture, *Issued)
		secret, env string // what the agent asks for, when not the approved secret
		want        error
		reason      string
	}{
		"reused": {prepare: func(t *testing.T, f *fixture, tok *Issued) {
			if _, err := f.fetch(tok.Token); err != nil {
				t.Fatal(err)
			}
			f.events = f.events[:1]
		}, want: ErrTokenUsed, reason: "already_used"},
		"expired": {prepare: func(_ *testing.T, f *fixture, _ *Issued) { f.clock = f.clock.Add(2 * time.Minute) }, want: ErrTokenExpired, reason: "expired"},
		"revoked": {prepare: func(t *testing.T, f *fixture, tok *Issued) {
			if err := f.Revoke(ctx, human, tok.ID); err != nil {
				t.Fatal(err)
			}
			if e := f.events[1]; e.Action != "agent.revoke" || e.Metadata["agent_name"] != "db-report-bot" {
				t.Errorf("revoke event: %+v", e)
			}
			f.events = f.events[:1]
		}, want: ErrTokenRevoked, reason: "revoked"},
		"other secret":      {secret: other, want: ErrWrongScope, reason: "wrong_scope"},
		"other environment": {env: "prod", want: ErrWrongScope, reason: "wrong_scope"},
		"secret moved":      {prepare: func(_ *testing.T, f *fixture, _ *Issued) { f.repo.target.Env = "prod" }, want: ErrWrongScope, reason: "wrong_scope"},
		"secret expired":    {prepare: func(_ *testing.T, f *fixture, _ *Issued) { f.repo.secExp = &f.clock }, want: ErrSecretExpired, reason: "secret_expired"},
	} {
		t.Run(name, func(t *testing.T) {
			f := setup(t, access.RoleAdmin)
			tok := f.issue(t)
			if tc.prepare != nil {
				tc.prepare(t, f, tok)
			}
			req := &FetchRequest{TargetID: f.target(), Environment: "dev"}
			if tc.secret != "" {
				req.SecretID = tc.secret
			}
			if tc.env != "" {
				req.Environment = tc.env
			}
			got, err := f.Fetch(ctx, tok.Token, "", req)
			if got != nil || !errors.Is(err, tc.want) {
				t.Errorf("got %+v, %v; want %v", got, err, tc.want)
			}
			f.expectEvents(t, tok.Token, "agent.issue:monthly revenue", "agent.deny:"+tc.reason)
		})
	}
}

func TestConcurrentUseServesOne(t *testing.T) {
	f := setup(t, access.RoleAdmin)
	tok := f.issue(t)
	var wg sync.WaitGroup
	var mu sync.Mutex
	served := 0
	for range 20 {
		wg.Go(func() {
			if _, err := f.fetch(tok.Token); err == nil {
				mu.Lock()
				served++
				mu.Unlock()
			}
		})
	}
	wg.Wait()
	if served != 1 {
		t.Errorf("served %d times", served)
	}
}

func TestUnknownAndForeignTokens(t *testing.T) {
	f := setup(t, access.RoleAdmin)
	for _, raw := range []string{"", "vat_unknown", "vst_" + strings.Repeat("a", 43), "eyJhbGciOi.x.y"} {
		if _, err := f.fetch(raw); !errors.Is(err, ErrInvalidToken) {
			t.Errorf("%q: got %v", raw, err)
		}
	}
}

// A value must not leave unless the token was really marked as used.
func TestFailedCommitReturnsNothing(t *testing.T) {
	f := setup(t, access.RoleAdmin)
	tok := f.issue(t)
	f.repo.useErr = errors.New("commit failed")
	if got, err := f.fetch(tok.Token); got != nil || err == nil {
		t.Errorf("got %+v, %v", got, err)
	}
	f.expectEvents(t, tok.Token, "agent.issue:monthly revenue")
}

func TestIssueRules(t *testing.T) {
	kind := func(err error) apperr.Kind {
		if ae, ok := apperr.As(err); ok {
			return ae.Kind
		}
		return 0
	}
	for name, tc := range map[string]struct {
		role   string
		actor  principal.Actor
		change func(*IssueRequest)
		want   apperr.Kind
	}{
		"viewer":              {access.RoleViewer, human, nil, apperr.KindForbidden},
		"not a member":        {"", human, nil, apperr.KindNotFound},
		"personal token":      {access.RoleAdmin, principal.Actor{UserID: human.UserID, ViaPAT: true}, nil, apperr.KindForbidden},
		"unknown secret":      {access.RoleAdmin, human, func(r *IssueRequest) { r.SecretID = uuid.NewString() }, apperr.KindNotFound},
		"another environment": {access.RoleAdmin, human, func(r *IssueRequest) { r.Environment = "prod" }, apperr.KindInvalid},
		"odd agent name":      {access.RoleAdmin, human, func(r *IssueRequest) { r.AgentName = "Bot\n!" }, apperr.KindInvalid},
		"blank reason":        {access.RoleAdmin, human, func(r *IssueRequest) { r.Reason = "  " }, apperr.KindInvalid},
	} {
		f := setup(t, tc.role)
		req := f.request()
		if tc.change != nil {
			tc.change(req)
		}
		if out, err := f.Issue(ctx, tc.actor, req); out != nil || kind(err) != tc.want || len(f.events) != 0 {
			t.Errorf("%s: got %+v, %v", name, out, err)
		}
	}
}

func TestRevokeRules(t *testing.T) {
	f := setup(t, access.RoleAdmin)
	tok := f.issue(t)
	if _, err := f.fetch(tok.Token); err != nil {
		t.Fatal(err)
	}
	if err := f.Revoke(ctx, human, tok.ID); !errors.Is(err, ErrNotActive) {
		t.Errorf("used token: got %v", err)
	}
	if err := f.Revoke(ctx, human, uuid.New()); !errors.Is(err, ErrNotFound) {
		t.Errorf("unknown token: got %v", err)
	}
	f.access = access.NewService(roles{}, plainNames{})
	if err := f.Revoke(ctx, human, tok.ID); !errors.Is(err, ErrNotFound) {
		t.Errorf("outsider: got %v", err)
	}
}

// temporary is a fixture whose target is a dynamic secret: the agent gets a login of its own.
func temporary(t *testing.T) *fixture {
	f := setup(t, access.RoleAdmin)
	f.repo.target.Temporary, f.repo.target.Path, f.repo.target.Key = true, "", "reports-db"
	return f
}

func TestTemporaryLogin(t *testing.T) {
	f := temporary(t)
	tok := f.issue(t)
	if f.logins.made != 0 {
		t.Error("a login was made before the agent needed it")
	}
	got, err := f.fetch(tok.Token)
	if err != nil || got.Value != secretValue || !got.Temporary || got.ExpiresAt == nil || f.logins.ttl != time.Minute || len(f.logins.live) != 1 {
		t.Fatalf("got %+v, %v, %d live for %v", got, err, len(f.logins.live), f.logins.ttl)
	}
	if _, err := f.fetch(tok.Token); !errors.Is(err, ErrTokenUsed) || f.logins.made != 1 {
		t.Errorf("second use: %v, %d logins made", err, f.logins.made)
	}
	for i, ended := range []bool{true, false} { // done twice is harmless
		if d, err := f.Done(ctx, tok.Token, ""); err != nil || d.Ended != ended || len(f.logins.live) != 0 {
			t.Errorf("done %d: %+v, %v, %d live", i+1, d, err, len(f.logins.live))
		}
	}
	f.expectEvents(t, tok.Token, "agent.issue:monthly revenue", "agent.use:approved", "agent.deny:already_used", "agent.done:login_deleted")
}

func TestTemporaryLoginFailures(t *testing.T) {
	f := temporary(t)
	tok := f.issue(t)
	f.logins.failMake = errors.New("no route to db.internal")
	if got, err := f.fetch(tok.Token); got != nil || !errors.Is(err, ErrLoginFailed) {
		t.Errorf("got %+v, %v", got, err)
	}
	f.logins.failMake = nil
	if _, err := f.fetch(tok.Token); !errors.Is(err, ErrTokenUsed) {
		t.Errorf("a failed login must still spend the token: %v", err)
	}
	f.expectEvents(t, tok.Token, "agent.issue:monthly revenue", "agent.deny:login_failed", "agent.deny:already_used")

	f = temporary(t)
	tok = f.issue(t)
	f.repo.leaseErr = errors.New("database down")
	if got, err := f.fetch(tok.Token); got != nil || err == nil || len(f.logins.live) != 0 {
		t.Errorf("an unrecorded login was left behind: %+v, %v, %d live", got, err, len(f.logins.live))
	}

	f = temporary(t)
	tok = f.issue(t)
	if _, err := f.fetch(tok.Token); err != nil {
		t.Fatal(err)
	}
	f.logins.failEnd = errors.New("database down")
	if _, err := f.Done(ctx, tok.Token, ""); !errors.Is(err, ErrLoginNotEnded) {
		t.Errorf("got %v", err)
	}
	f.logins.failEnd = nil
	if d, err := f.Done(ctx, tok.Token, ""); err != nil || !d.Ended {
		t.Errorf("a retry must work: %+v, %v", d, err)
	}
}

func TestDoneWithoutALogin(t *testing.T) {
	f := setup(t, access.RoleAdmin)
	tok := f.issue(t)
	if d, err := f.Done(ctx, tok.Token, ""); err != nil || d.Ended {
		t.Errorf("stored secret: %+v, %v", d, err)
	}
	for _, raw := range []string{"", "vat_unknown", "vst_x"} {
		if _, err := f.Done(ctx, raw, ""); !errors.Is(err, ErrInvalidToken) {
			t.Errorf("%q: %v", raw, err)
		}
	}
}

func TestOneTarget(t *testing.T) {
	id := uuid.NewString()
	f := setup(t, access.RoleAdmin)
	tok := f.issue(t)
	for name, target := range map[string]TargetID{"none": {}, "both": {SecretID: id, DynamicID: id}} {
		req := f.request()
		req.TargetID = target
		if _, err := f.Issue(ctx, human, req); !errors.Is(err, ErrOneTarget) {
			t.Errorf("issue with %s: %v", name, err)
		}
		if _, err := f.Fetch(ctx, tok.Token, "", &FetchRequest{TargetID: target, Environment: "dev"}); !errors.Is(err, ErrOneTarget) {
			t.Errorf("fetch with %s: %v", name, err)
		}
	}
	// the right id, but as the other kind
	if _, err := f.Fetch(ctx, tok.Token, "", &FetchRequest{TargetID: TargetID{DynamicID: f.repo.target.ID.String()}, Environment: "dev"}); !errors.Is(err, ErrWrongScope) {
		t.Errorf("got %v", err)
	}
}
