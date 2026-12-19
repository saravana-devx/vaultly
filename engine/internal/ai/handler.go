package ai

import (
	"errors"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"vaultly/internal/httpx"
)

// askTimeout covers both provider calls (embed, then chat).
const askTimeout = 45 * time.Second

type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

// Status tells the web app whether the assistant is on.
func Status(enabled bool) gin.HandlerFunc {
	return func(c *gin.Context) {
		httpx.Success(c, http.StatusOK, MsgStatus, StatusResponse{Enabled: enabled})
	}
}

func (h *Handler) Ask(c *gin.Context) {
	var body AskRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, askTimeout)
	defer cancel()
	out, err := h.svc.Ask(ctx, body.Question)
	if err != nil {
		if errors.Is(err, ErrBusy) {
			log.Printf("ai: %v", err) // Fail logs only unexpected errors, and this one needs the operator's attention
		}
		httpx.Fail(c, err) // logs any other cause; the client gets a generic 500
		return
	}
	// TODO(audit): record an "ai.ask" entry with the user id (principal.From(c).UserID) and the
	// question text only, never the answer, the prompt or the retrieved context. audit_logs.org_id
	// is NOT NULL and this route has no workspace, so decide first which org the entry belongs to.
	httpx.Success(c, http.StatusOK, MsgAnswered, out)
}
