package agenttoken

import (
	"time"

	"github.com/google/uuid"

	"vaultly/internal/pathutil"
)

// Issued is returned once, at creation: the raw token is never retrievable again.
type Issued struct {
	ID          uuid.UUID `json:"id"`
	Token       string    `json:"token"`
	AgentName   string    `json:"agent_name"`
	Environment string    `json:"environment"`
	ExpiresAt   time.Time `json:"expires_at"`
}

// Fetched is the secret handed to the agent's code.
type Fetched struct {
	Key         string `json:"key"`
	Environment string `json:"environment"`
	Value       string `json:"value"`
	// Temporary means the value is a login made for this one use. The agent should say when it is
	// done (POST /agent/done), and the login is deleted; otherwise it ends at ExpiresAt.
	Temporary bool       `json:"temporary"`
	ExpiresAt *time.Time `json:"expires_at,omitempty"`
}

// Done tells the agent whether a login was deleted.
type Done struct {
	Ended bool `json:"ended"`
}

type New struct {
	Hash      []byte
	AgentName string
	Target    *Target
	ExpiresAt time.Time
	CreatedBy uuid.UUID
}

// Target is what a token is for: where it lives, never its value.
type Target struct {
	ID               uuid.UUID
	Temporary        bool // a dynamic secret: ID is its definition and Key its name
	ProjectID, OrgID uuid.UUID
	Env, Path, Key   string
}

func (t *Target) resource() string {
	if t.Temporary {
		return t.Key
	}
	return pathutil.Join(t.Path, t.Key)
}

// Record is a stored token with its secret, as read for use or revocation.
type Record struct {
	Target
	TokenID         uuid.UUID
	Hash            []byte
	AgentName       string
	Environment     string // the environment it was approved for
	ExpiresAt       time.Time
	UsedAt          *time.Time
	RevokedAt       *time.Time
	SecretExpiresAt *time.Time
	Ciphertext      []byte     // of a stored secret
	LeaseID         *uuid.UUID // the login made for a dynamic secret, while it exists
}
