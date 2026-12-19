package ai

import (
	"time"

	"vaultly/internal/audit"
)

type AskRequest struct {
	Question string `json:"question" binding:"required,min=3,max=500"`
}

type AuditSearchRequest struct {
	Query string `json:"query" binding:"required,min=3,max=500"`
	// OrgID narrows the search to one workspace; without it, every workspace the caller administers.
	OrgID string `json:"org_id" binding:"omitempty,uuid"`
	// Timezone (such as "Asia/Kolkata") decides where days like "today" begin. UTC by default.
	Timezone string `json:"timezone" binding:"max=64"`
}

// AuditFilters shows how the sentence was understood.
type AuditFilters struct {
	Action      string     `json:"action,omitempty"`
	Environment string     `json:"environment,omitempty"`
	Actor       string     `json:"actor,omitempty"`
	From        *time.Time `json:"from,omitempty"`
	To          *time.Time `json:"to,omitempty"`
	Limit       int        `json:"limit"`
}

type AuditSearchResponse struct {
	FiltersUsed AuditFilters       `json:"filters_used"`
	Results     []audit.FoundEntry `json:"results"`
}

type StatusResponse struct {
	Enabled bool `json:"enabled"`
}

type SourceRef struct {
	Source  string `json:"source"`
	Snippet string `json:"snippet"`
}

type AskResponse struct {
	Answer  string      `json:"answer"`
	Sources []SourceRef `json:"sources"`
}
