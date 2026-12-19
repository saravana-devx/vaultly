package agentrun

import (
	"context"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"vaultly/internal/httpx"
	"vaultly/internal/principal"
)

type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

func (h *Handler) Status(c *gin.Context) {
	httpx.Success(c, http.StatusOK, MsgStatus, h.svc.Status(c.Request.Context()))
}

func (h *Handler) Start(c *gin.Context) {
	var body StartRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, runTimeout)
	defer cancel()
	out, err := h.svc.Start(ctx, principal.From(c), &body)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgStarted, out)
}

func (h *Handler) Approve(c *gin.Context) {
	id, ok := httpx.UUIDParam(c, "id")
	if !ok {
		return
	}
	var body ApproveRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, runTimeout)
	defer cancel()
	out, err := h.svc.Approve(ctx, principal.From(c), id, &body)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgApproved, out)
}

func (h *Handler) Deny(c *gin.Context) {
	onRun(c, MsgDenied, h.svc.Deny)
}

func (h *Handler) Reuse(c *gin.Context) {
	onRun(c, MsgReuseTried, h.svc.Reuse)
}

// onRun serves the actions that need nothing but the run's id.
func onRun[T any](c *gin.Context, message string, do func(context.Context, principal.Actor, uuid.UUID) (*T, error)) {
	id, ok := httpx.UUIDParam(c, "id")
	if !ok {
		return
	}
	ctx, cancel := httpx.Timeout(c, runTimeout)
	defer cancel()
	out, err := do(ctx, principal.From(c), id)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, message, out)
}

func (h *Handler) AddSample(c *gin.Context) {
	var body SampleRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, 20*time.Second) // connects to the database to check the login
	defer cancel()
	out, err := h.svc.AddSample(ctx, principal.From(c), &body)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusCreated, MsgSampleAdded, out)
}
