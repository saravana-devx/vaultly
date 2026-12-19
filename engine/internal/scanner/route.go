package scanner

import (
	"time"

	"github.com/gin-gonic/gin"

	"vaultly/internal/middleware"
)

// RegisterRoutes adds the scanner to u, which must be the signed-in users' group (middleware.UserAuth).
func RegisterRoutes(u *gin.RouterGroup, h *Handler, m *middleware.Set) {
	u.POST("/scanner/scan", m.Limit("scan", 30, time.Minute, middleware.ByUser), h.Scan)
}
