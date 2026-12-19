package routes

import (
	"time"

	"github.com/gin-gonic/gin"

	"vaultly/internal/middleware"
)

// registerAgentTokens is the human side: approve an agent, or take the approval back. Approving needs
// the same fresh passkey check as revealing the secret; revoking must never be held up by one.
func registerAgentTokens(u *gin.RouterGroup, h Handlers, m *middleware.Set) {
	u.POST("/agent-tokens", m.Limit("agent-issue", 30, time.Minute, middleware.ByUser), m.StepUp(), h.AgentToken.Issue)
	u.POST("/agent-tokens/:id/revoke", h.AgentToken.Revoke)

	// The report agent, from the web app. Starting a run costs AI provider calls.
	u.GET("/agent-runs/status", h.AgentRun.Status)
	u.POST("/agent-runs", m.Limit("agent-run", 10, time.Minute, middleware.ByUser), h.AgentRun.Start)
	u.POST("/agent-runs/sample", h.AgentRun.AddSample)
	u.POST("/agent-runs/:id/approve", m.Limit("agent-issue", 30, time.Minute, middleware.ByUser), m.StepUp(), h.AgentRun.Approve)
	u.POST("/agent-runs/:id/deny", h.AgentRun.Deny)
	u.POST("/agent-runs/:id/reuse", m.Limit("agent-run", 10, time.Minute, middleware.ByUser), h.AgentRun.Reuse)
}

// registerAgent is the agent's side. The single-use token is the only credential it accepts, so the
// limit is per IP address.
func registerAgent(api *gin.RouterGroup, h Handlers, m *middleware.Set) {
	limit := m.Limit("agent-secret", 30, time.Minute, middleware.ByIP)
	api.GET("/agent/secret", limit, h.AgentToken.Fetch)
	api.POST("/agent/done", limit, h.AgentToken.Done)
}
