package agenttoken

import (
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"vaultly/internal/httpx"
	"vaultly/internal/principal"
)

type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

func (h *Handler) Issue(c *gin.Context) {
	var body IssueRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	out, err := h.svc.Issue(ctx, principal.From(c), &body)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusCreated, MsgIssued, out)
}

func (h *Handler) Revoke(c *gin.Context) {
	id, ok := httpx.UUIDParam(c, "id")
	if !ok {
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	if err := h.svc.Revoke(ctx, principal.From(c), id); err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgRevoked, nil)
}

// Fetch is authenticated by the agent token alone, so it runs outside the signed-in routes.
func (h *Handler) Fetch(c *gin.Context) {
	raw, ok := agentToken(c)
	if !ok {
		return
	}
	var q FetchRequest
	if err := c.ShouldBindQuery(&q); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, 20*time.Second)
	defer cancel()
	out, err := h.svc.Fetch(ctx, raw, c.ClientIP(), &q)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgFetched, out)
}

// Done is also authenticated by the agent token, by then a spent one.
func (h *Handler) Done(c *gin.Context) {
	raw, ok := agentToken(c)
	if !ok {
		return
	}
	ctx, cancel := httpx.Timeout(c, 20*time.Second) // deleting a login waits for the customer's database
	defer cancel()
	out, err := h.svc.Done(ctx, raw, c.ClientIP())
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgDone, out)
}

func agentToken(c *gin.Context) (string, bool) {
	raw, ok := strings.CutPrefix(c.GetHeader("Authorization"), "Bearer ")
	if !ok {
		httpx.Fail(c, ErrInvalidToken)
	}
	return strings.TrimSpace(raw), ok
}
