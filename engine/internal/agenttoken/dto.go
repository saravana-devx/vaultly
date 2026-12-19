package agenttoken

import "github.com/google/uuid"

// TargetID names what a token is for: a stored secret, or a dynamic secret, which gives the agent a
// login of its own. Exactly one is set.
type TargetID struct {
	SecretID  string `json:"secret_id" form:"secret_id" binding:"omitempty,uuid"`
	DynamicID string `json:"dynamic_id" form:"dynamic_id" binding:"omitempty,uuid"`
}

func (t TargetID) parse() (id uuid.UUID, temporary bool, err error) {
	if (t.SecretID == "") == (t.DynamicID == "") {
		return uuid.Nil, false, ErrOneTarget
	}
	if id, err = uuid.Parse(t.SecretID + t.DynamicID); err != nil {
		return uuid.Nil, false, ErrOneTarget
	}
	return id, t.DynamicID != "", nil
}

type IssueRequest struct {
	TargetID
	AgentName   string `json:"agent_name" binding:"required,max=64"`
	Environment string `json:"environment" binding:"required,max=64"`
	// TTLSeconds defaults to 2 minutes.
	TTLSeconds int `json:"ttl_seconds" binding:"omitempty,min=10,max=600"`
	// Reason is why the agent needs the secret. It is kept in the audit log.
	Reason string `json:"reason" binding:"required,max=200"`
}

// FetchRequest states what the agent expects to get. The token already decides that; a mismatch
// means it is being used for something it was not approved for.
type FetchRequest struct {
	TargetID
	Environment string `form:"environment" binding:"required,max=64"`
}
