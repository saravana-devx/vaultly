package agentrun

import (
	"encoding/json"

	"github.com/google/uuid"

	"vaultly/internal/agenttoken"
)

type StartRequest struct {
	ProjectID string `json:"project_id" binding:"required,uuid"`
	Question  string `json:"question" binding:"required,min=3,max=300"`
}

type SampleRequest struct {
	ProjectID string `json:"project_id" binding:"required,uuid"`
}

// ApproveRequest repeats what the person was shown, so the token covers exactly that, whatever the
// agent says by then.
type ApproveRequest struct {
	agenttoken.TargetID
	Environment string `json:"environment" binding:"required,max=64"`
	Reason      string `json:"reason" binding:"required,max=200"`
}

type StatusResponse struct {
	Enabled bool `json:"enabled"`
	// Sample says whether the server can add a login for its sample database.
	Sample bool `json:"sample"`
}

type AccessRequest struct {
	SecretName  string `json:"secret_name"`
	Environment string `json:"environment"`
	Path        string `json:"path"`
	Reason      string `json:"reason"`
	// What fits the request in the project: a dynamic secret, which gives the agent a login of its own,
	// or else a stored secret. Both are empty when there is neither.
	DynamicID string `json:"dynamic_id,omitempty"`
	SecretID  string `json:"secret_id,omitempty"`
}

type Report struct {
	Name string          `json:"name"`
	Rows json.RawMessage `json:"rows"` // as the agent sent them, to keep the column order
	// LoginDeleted says that the login made for this report is gone again.
	LoginDeleted bool `json:"login_deleted"`
}

type Run struct {
	ID       uuid.UUID      `json:"id"`
	Status   string         `json:"status"` // waiting | done | failed
	Question string         `json:"question"`
	Request  *AccessRequest `json:"request,omitempty"`
	Answer   string         `json:"answer,omitempty"`
	Report   *Report        `json:"report,omitempty"`
	Error    string         `json:"error,omitempty"`
}

// ReuseResult is what happened when the agent tried its old credentials again, as a thief would.
type ReuseResult struct {
	Token Attempt  `json:"token"`
	Login *Attempt `json:"login,omitempty"` // only for a login made for the report
}

type Attempt struct {
	Refused bool   `json:"refused"`
	Detail  string `json:"detail"`
}

type SampleResult struct {
	DynamicID uuid.UUID `json:"dynamic_id"`
}
