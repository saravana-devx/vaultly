package passkey

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"vaultly/internal/httpx"
	"vaultly/internal/principal"
)

type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

func (h *Handler) List(c *gin.Context) {
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	out, err := h.svc.List(ctx, principal.From(c))
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgPasskeysFetched, out)
}

func (h *Handler) RegisterBegin(c *gin.Context) {
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	out, err := h.svc.BeginRegistration(ctx, principal.From(c))
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgRegisterOptions, out)
}

func (h *Handler) RegisterFinish(c *gin.Context) {
	var body RegisterFinishRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	out, err := h.svc.FinishRegistration(ctx, principal.From(c), &body)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	msg := MsgPasskeyAdded
	if len(out.RecoveryCodes) > 0 {
		msg = MsgPasskeyAddedRC
	}
	httpx.Success(c, http.StatusCreated, msg, out)
}

func (h *Handler) Delete(c *gin.Context) {
	id, ok := httpx.UUIDParam(c, "id")
	if !ok {
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	if err := h.svc.Delete(ctx, principal.From(c), id); err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgPasskeyRemoved, nil)
}

func (h *Handler) RegenerateRecoveryCodes(c *gin.Context) {
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	codes, err := h.svc.RegenerateRecoveryCodes(ctx, principal.From(c))
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgRecoveryCodes, RecoveryCodesResponse{RecoveryCodes: codes})
}

func (h *Handler) StepUpBegin(c *gin.Context) {
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	out, err := h.svc.BeginStepUp(ctx, principal.From(c))
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgStepUpOptions, out)
}

func (h *Handler) StepUpFinish(c *gin.Context) {
	var body AssertionRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	out, err := h.svc.FinishStepUp(ctx, principal.From(c), body.Credential)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgStepUpDone, out)
}
