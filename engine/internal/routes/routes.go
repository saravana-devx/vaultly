// Package routes maps URLs to handlers. Each file registers one area of the API.
package routes

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"vaultly/internal/agentrun"
	"vaultly/internal/agenttoken"
	"vaultly/internal/ai"
	"vaultly/internal/audit"
	"vaultly/internal/backup"
	"vaultly/internal/dynamic"
	"vaultly/internal/integration"
	"vaultly/internal/invite"
	"vaultly/internal/member"
	"vaultly/internal/middleware"
	"vaultly/internal/org"
	"vaultly/internal/passkey"
	"vaultly/internal/project"
	"vaultly/internal/scanner"
	"vaultly/internal/secret"
	"vaultly/internal/token"
	"vaultly/internal/user"
	"vaultly/internal/webhook"
)

type Handlers struct {
	User        *user.Handler
	Passkey     *passkey.Handler
	Org         *org.Handler
	Member      *member.Handler
	Invite      *invite.Handler
	Project     *project.Handler
	Secret      *secret.Handler
	Token       *token.Handler
	Webhook     *webhook.Handler
	Integration *integration.Handler
	Dynamic     *dynamic.Handler
	Backup      *backup.Handler
	Audit       *audit.Handler
	AgentToken  *agenttoken.Handler
	AgentRun    *agentrun.Handler
	Scanner     *scanner.Handler
	AI          *ai.Handler // nil unless AI_ENABLED=true
}

func Register(r *gin.Engine, h Handlers, m *middleware.Set) {
	r.Use(gin.Recovery(), gin.Logger(), m.CORS(), m.SecurityHeaders())
	r.GET("/healthz", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"status": "ok"}) })

	api := r.Group("/api", m.Limit("ip", 600, time.Minute, middleware.ByIP))
	registerAuth(api, h, m)

	users := api.Group("", m.UserAuth(), m.Limit("user", 600, time.Minute, middleware.ByUser))
	registerAccount(users, h, m)
	registerWorkspace(users, h, m)
	registerProject(users, h, m)
	registerAgentTokens(users, h, m)
	ai.RegisterRoutes(users, h.AI, m)
	scanner.RegisterRoutes(users, h.Scanner, m)

	registerMachine(api, h, m)
	registerAgent(api, h, m)
}
