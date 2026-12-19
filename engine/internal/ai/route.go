package ai

import (
	"time"

	"github.com/gin-gonic/gin"

	"vaultly/internal/middleware"
)

// RegisterRoutes adds the assistant to u, which must be the signed-in users' group
// (middleware.UserAuth). h is nil when the assistant is off: only the status route exists then,
// so the web app knows not to show it. Every question costs two paid provider calls, hence its own limit.
func RegisterRoutes(u *gin.RouterGroup, h *Handler, m *middleware.Set) {
	u.GET("/ai/status", Status(h != nil))
	if h == nil {
		return
	}
	u.POST("/ai/ask", m.Limit("ai-ask", 20, time.Minute, middleware.ByUser), h.Ask)
}
