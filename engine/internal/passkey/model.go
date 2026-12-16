package passkey

import (
	"time"

	"github.com/go-webauthn/webauthn/protocol"
	"github.com/go-webauthn/webauthn/webauthn"
	"github.com/google/uuid"
)

// Passkey is the public view of a stored credential.
type Passkey struct {
	ID         uuid.UUID  `json:"id"`
	Name       string     `json:"name"`
	Transports []string   `json:"transports"`
	Synced     bool       `json:"synced"` // backed up to a cloud keychain (iCloud, Google Password Manager…)
	CreatedAt  time.Time  `json:"created_at"`
	LastUsedAt *time.Time `json:"last_used_at"`
}

// Record is a row as stored: the name is sealed (see internal/pii).
type Record struct {
	ID         uuid.UUID
	UserID     uuid.UUID
	NameEnc    string
	Cred       webauthn.Credential
	CreatedAt  time.Time
	LastUsedAt *time.Time
}

// Factors is what the account has besides passkeys; it decides whether the last passkey may go.
type Factors struct {
	TOTP         bool
	RecoveryLeft int
}

// waUser adapts a Vaultly account to the webauthn.User interface.
type waUser struct {
	id          uuid.UUID
	name        string
	displayName string
	creds       []webauthn.Credential
}

// WebAuthnID is the user handle the authenticator stores. The account's random UUID is opaque and
// stable, which is all the spec asks; it never reveals the email.
func (u *waUser) WebAuthnID() []byte                         { return u.id[:] }
func (u *waUser) WebAuthnName() string                       { return u.name }
func (u *waUser) WebAuthnDisplayName() string                { return u.displayName }
func (u *waUser) WebAuthnCredentials() []webauthn.Credential { return u.creds }

func transportsOf(c webauthn.Credential) []string {
	out := make([]string, 0, len(c.Transport))
	for _, t := range c.Transport {
		out = append(out, string(t))
	}
	return out
}

func toTransports(ss []string) []protocol.AuthenticatorTransport {
	out := make([]protocol.AuthenticatorTransport, 0, len(ss))
	for _, s := range ss {
		out = append(out, protocol.AuthenticatorTransport(s))
	}
	return out
}
