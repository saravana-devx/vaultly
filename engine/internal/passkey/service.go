// Package passkey adds WebAuthn passkeys as a second sign-in factor and as the step-up check
// before sensitive actions.
//
// Every WebAuthn exchange ("ceremony") has two halves. Begin: the server makes a random challenge
// and remembers it (Redis, 5 minutes). Finish: the browser has the authenticator sign that challenge
// with a private key that never leaves the device, and the server checks the signature with the
// public key it stored at registration. A fresh challenge each time means a captured answer can't be
// replayed; the browser also signs the page's origin, so a look-alike phishing site gets nothing usable.
package passkey

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"log"
	"strings"
	"time"

	"github.com/go-webauthn/webauthn/protocol"
	"github.com/go-webauthn/webauthn/webauthn"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"

	"vaultly/internal/auth"
	"vaultly/internal/principal"
	"vaultly/internal/tokenutil"
)

const (
	CeremonyTTL       = 5 * time.Minute
	maxPasskeys       = 10
	recoveryCodeCount = 10
)

// Store is the storage passkeys need; *Repository implements it.
type Store interface {
	List(ctx context.Context, userID uuid.UUID) ([]Record, error)
	Count(ctx context.Context, userID uuid.UUID) (int, error)
	Factors(ctx context.Context, userID uuid.UUID) (Factors, error)
	Insert(ctx context.Context, userID uuid.UUID, nameEnc string, c *webauthn.Credential, codeHashes [][]byte) (*Record, error)
	Touch(ctx context.Context, c *webauthn.Credential) error
	Delete(ctx context.Context, userID, id uuid.UUID) (nameEnc string, err error)
	ReplaceRecoveryCodes(ctx context.Context, userID uuid.UUID, codeHashes [][]byte) error
}

// Accounts is what passkeys need from the user domain; *user.Service implements it.
type Accounts interface {
	Account(ctx context.Context, id uuid.UUID) (email, name string, err error)
	RecordUser(ctx context.Context, a principal.Actor, action string, md map[string]any)
}

// Sealer hides the passkey's display name at rest; *pii.Box implements it.
type Sealer interface {
	Seal(field, plain string) string
	Open(field, s string) (string, error)
}

const fName = "webauthn_credentials.name"

type Service struct {
	repo     Store
	wa       *webauthn.WebAuthn
	rdb      *redis.Client
	box      Sealer
	sessions *auth.Manager
	accounts Accounts
}

// Config is the relying party: who the passkeys belong to. RPID is the domain the browser binds each
// passkey to ("localhost" in dev, your domain in production). Origins are the exact page origins allowed
// to use them; a signature made on any other origin is rejected.
type Config struct {
	RPID    string
	RPName  string
	Origins []string
}

func NewService(cfg Config, repo Store, rdb *redis.Client, box Sealer, sessions *auth.Manager, accounts Accounts) (*Service, error) {
	timeout := webauthn.TimeoutConfig{Enforce: true, Timeout: CeremonyTTL, TimeoutUVD: CeremonyTTL}
	wa, err := webauthn.New(&webauthn.Config{
		RPID:          cfg.RPID,
		RPDisplayName: cfg.RPName,
		RPOrigins:     cfg.Origins,
		Timeouts:      webauthn.TimeoutsConfig{Login: timeout, Registration: timeout},
	})
	if err != nil {
		return nil, err
	}
	return &Service{repo: repo, wa: wa, rdb: rdb, box: box, sessions: sessions, accounts: accounts}, nil
}

// --- management (Settings page) ---

func (s *Service) List(ctx context.Context, a principal.Actor) ([]Passkey, error) {
	recs, err := s.repo.List(ctx, a.UserID)
	if err != nil {
		return nil, err
	}
	out := make([]Passkey, 0, len(recs))
	for _, r := range recs {
		p, err := s.view(&r)
		if err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, nil
}

// Count is used by login (is a passkey step owed?) and by the step-up middleware.
func (s *Service) Count(ctx context.Context, userID uuid.UUID) (int, error) {
	return s.repo.Count(ctx, userID)
}

// BeginRegistration returns the options for navigator.credentials.create().
func (s *Service) BeginRegistration(ctx context.Context, a principal.Actor) (*protocol.CredentialCreation, error) {
	if a.ViaPAT {
		return nil, ErrNeedSession
	}
	u, err := s.user(ctx, a.UserID)
	if err != nil {
		return nil, err
	}
	if len(u.creds) >= maxPasskeys {
		return nil, ErrTooMany
	}
	creation, sess, err := s.wa.BeginRegistration(u,
		// The browser refuses to create a second passkey on an authenticator that already has one.
		webauthn.WithExclusions(webauthn.Credentials(u.creds).CredentialDescriptors()),
		webauthn.WithAuthenticatorSelection(protocol.AuthenticatorSelection{
			ResidentKey: protocol.ResidentKeyRequirementPreferred,
			// "required" makes the device ask for the fingerprint, face or PIN, not just a tap.
			UserVerification: protocol.VerificationRequired,
		}),
	)
	if err != nil {
		return nil, err
	}
	if err := s.saveCeremony(ctx, regKey(a.UserID), sess); err != nil {
		return nil, err
	}
	return creation, nil
}

// FinishRegistration verifies the browser's answer and stores the new public key. The first second
// factor on an account also creates its recovery codes, returned once.
func (s *Service) FinishRegistration(ctx context.Context, a principal.Actor, req *RegisterFinishRequest) (*RegisterFinishResponse, error) {
	if a.ViaPAT {
		return nil, ErrNeedSession
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		return nil, ErrNameRequired
	}
	sess, err := s.takeCeremony(ctx, regKey(a.UserID))
	if err != nil {
		return nil, err
	}
	u, err := s.user(ctx, a.UserID)
	if err != nil {
		return nil, err
	}
	if len(u.creds) >= maxPasskeys {
		return nil, ErrTooMany
	}
	parsed, err := protocol.ParseCredentialCreationResponseBytes(req.Credential)
	if err != nil {
		return nil, rejected("register: parse", err)
	}
	cred, err := s.wa.CreateCredential(u, *sess, parsed)
	if err != nil {
		return nil, rejected("register: verify", err)
	}
	f, err := s.repo.Factors(ctx, a.UserID)
	if err != nil {
		return nil, err
	}
	var codes []string
	var hashes [][]byte
	if f.RecoveryLeft == 0 {
		codes, hashes = newRecoveryCodes()
	}
	rec, err := s.repo.Insert(ctx, a.UserID, s.box.Seal(fName, name), cred, hashes)
	if err != nil {
		return nil, err
	}
	p, err := s.view(rec)
	if err != nil {
		return nil, err
	}
	s.accounts.RecordUser(ctx, a, "auth.passkey_added", map[string]any{"passkey_id": p.ID, "name": p.Name, "synced": p.Synced})
	return &RegisterFinishResponse{Passkey: p, RecoveryCodes: codes}, nil
}

func (s *Service) Delete(ctx context.Context, a principal.Actor, id uuid.UUID) error {
	if a.ViaPAT {
		return ErrNeedSession
	}
	nameEnc, err := s.repo.Delete(ctx, a.UserID, id)
	if err != nil {
		return err
	}
	name, _ := s.box.Open(fName, nameEnc)
	s.accounts.RecordUser(ctx, a, "auth.passkey_removed", map[string]any{"passkey_id": id, "name": name})
	return nil
}

// RegenerateRecoveryCodes is for accounts whose only factor is passkeys (no authenticator-app code to
// confirm with). The route sits behind the step-up check, so a fresh passkey answer is the confirmation.
func (s *Service) RegenerateRecoveryCodes(ctx context.Context, a principal.Actor) ([]string, error) {
	if a.ViaPAT {
		return nil, ErrNeedSession
	}
	n, err := s.repo.Count(ctx, a.UserID)
	if err != nil {
		return nil, err
	}
	if n == 0 {
		return nil, ErrNoPasskeys
	}
	codes, hashes := newRecoveryCodes()
	if err := s.repo.ReplaceRecoveryCodes(ctx, a.UserID, hashes); err != nil {
		return nil, err
	}
	s.accounts.RecordUser(ctx, a, "auth.mfa_recovery_regenerated", map[string]any{"via": "passkey"})
	return codes, nil
}

// --- sign-in second step (called by the user domain, keyed by the MFA challenge) ---

// BeginLogin returns the options for navigator.credentials.get() during sign-in. key is the
// short-lived MFA challenge the password step returned.
func (s *Service) BeginLogin(ctx context.Context, key string, userID uuid.UUID) (any, error) {
	return s.beginAssertion(ctx, loginKey(key), userID)
}

// FinishLogin checks the signed answer. The challenge is single use: a failed attempt needs a new Begin.
func (s *Service) FinishLogin(ctx context.Context, key string, userID uuid.UUID, credential []byte) error {
	_, err := s.finishAssertion(ctx, loginKey(key), userID, credential)
	return err
}

// --- step-up (re-verify before reveal/delete/export) ---

func (s *Service) BeginStepUp(ctx context.Context, a principal.Actor) (any, error) {
	if a.ViaPAT {
		return nil, ErrNeedSession
	}
	return s.beginAssertion(ctx, stepKey(a.UserID), a.UserID)
}

func (s *Service) FinishStepUp(ctx context.Context, a principal.Actor, credential []byte) (*StepUpResponse, error) {
	if a.ViaPAT {
		return nil, ErrNeedSession
	}
	if _, err := s.finishAssertion(ctx, stepKey(a.UserID), a.UserID, credential); err != nil {
		if errors.Is(err, ErrPasskeyRejected) || errors.Is(err, ErrPasskeyCloned) {
			s.accounts.RecordUser(ctx, a, "auth.mfa_failed", map[string]any{"method": "passkey", "stage": "step_up"})
		}
		return nil, err
	}
	tok, err := s.sessions.NewStepUpToken(ctx, a.UserID)
	if err != nil {
		return nil, err
	}
	return &StepUpResponse{StepUpToken: tok, ExpiresIn: int(auth.StepUpTTL.Seconds())}, nil
}

// --- shared ceremony plumbing ---

func (s *Service) beginAssertion(ctx context.Context, key string, userID uuid.UUID) (any, error) {
	u, err := s.user(ctx, userID)
	if err != nil {
		return nil, err
	}
	if len(u.creds) == 0 {
		return nil, ErrNoPasskeys
	}
	// allowCredentials lists this user's passkeys, so the browser only offers the right ones.
	assertion, sess, err := s.wa.BeginLogin(u, webauthn.WithUserVerification(protocol.VerificationRequired))
	if err != nil {
		return nil, err
	}
	if err := s.saveCeremony(ctx, key, sess); err != nil {
		return nil, err
	}
	return assertion, nil
}

func (s *Service) finishAssertion(ctx context.Context, key string, userID uuid.UUID, credential []byte) (*webauthn.Credential, error) {
	sess, err := s.takeCeremony(ctx, key)
	if err != nil {
		return nil, err
	}
	u, err := s.user(ctx, userID)
	if err != nil {
		return nil, err
	}
	parsed, err := protocol.ParseCredentialRequestResponseBytes(credential)
	if err != nil {
		return nil, rejected("assert: parse", err)
	}
	cred, err := s.wa.ValidateLogin(u, *sess, parsed)
	if err != nil {
		return nil, rejected("assert: verify", err)
	}
	// The counter went backwards: two copies of the private key may exist. Synced passkeys always
	// report 0, which the library does not treat as a warning.
	if cred.Authenticator.CloneWarning {
		return nil, ErrPasskeyCloned
	}
	if err := s.repo.Touch(ctx, cred); err != nil {
		return nil, err
	}
	return cred, nil
}

func (s *Service) user(ctx context.Context, userID uuid.UUID) (*waUser, error) {
	email, name, err := s.accounts.Account(ctx, userID)
	if err != nil {
		return nil, err
	}
	recs, err := s.repo.List(ctx, userID)
	if err != nil {
		return nil, err
	}
	u := &waUser{id: userID, name: email, displayName: name, creds: make([]webauthn.Credential, len(recs))}
	for i, r := range recs {
		u.creds[i] = r.Cred
	}
	return u, nil
}

func (s *Service) view(r *Record) (Passkey, error) {
	name, err := s.box.Open(fName, r.NameEnc)
	if err != nil {
		return Passkey{}, err
	}
	return Passkey{ID: r.ID, Name: name, Transports: transportsOf(r.Cred), Synced: r.Cred.Flags.BackupState,
		CreatedAt: r.CreatedAt, LastUsedAt: r.LastUsedAt}, nil
}

// Ceremony state lives in Redis for 5 minutes and is deleted on first read, so each challenge
// can be answered once.
func (s *Service) saveCeremony(ctx context.Context, key string, sess *webauthn.SessionData) error {
	b, err := json.Marshal(sess)
	if err != nil {
		return err
	}
	return s.rdb.Set(ctx, key, b, CeremonyTTL).Err()
}

func (s *Service) takeCeremony(ctx context.Context, key string) (*webauthn.SessionData, error) {
	b, err := s.rdb.GetDel(ctx, key).Bytes()
	if err == redis.Nil {
		return nil, ErrCeremonyExpired
	}
	if err != nil {
		return nil, err
	}
	sess := &webauthn.SessionData{}
	if err := json.Unmarshal(b, sess); err != nil {
		return nil, err
	}
	return sess, nil
}

func regKey(userID uuid.UUID) string  { return "wa:reg:" + userID.String() }
func stepKey(userID uuid.UUID) string { return "wa:step:" + userID.String() }
func loginKey(challenge string) string {
	h := sha256.Sum256([]byte(challenge))
	return "wa:login:" + hex.EncodeToString(h[:])
}

// rejected logs the library's reason (useful when an origin or RP ID is misconfigured) and returns
// a generic error, so the client learns nothing about why a signature failed.
func rejected(stage string, err error) error {
	var pe *protocol.Error
	if errors.As(err, &pe) {
		log.Printf("passkey %s: %s: %s", stage, pe.Details, pe.DevInfo)
	} else {
		log.Printf("passkey %s: %v", stage, err)
	}
	return ErrPasskeyRejected
}

func newRecoveryCodes() ([]string, [][]byte) {
	codes := auth.NewRecoveryCodes(recoveryCodeCount)
	hashes := make([][]byte, len(codes))
	for i, c := range codes {
		hashes[i] = tokenutil.Hash(auth.NormRecoveryCode(c))
	}
	return codes, hashes
}
