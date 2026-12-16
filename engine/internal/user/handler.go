package user

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"vaultly/internal/auth"
	"vaultly/internal/httpx"
	"vaultly/internal/principal"
)

const refreshCookie = "vaultly_rt"

type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

func (h *Handler) Register(c *gin.Context) {
	var body RegisterRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	session, err := h.svc.Register(ctx, &body, c.ClientIP())
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	h.respond(c, http.StatusCreated, MsgRegistered, session)
}

func (h *Handler) Login(c *gin.Context) {
	var body LoginRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	session, err := h.svc.Login(ctx, &body, c.ClientIP())
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	if session.MFAChallenge != "" { // no cookie yet: the second factor is still owed
		httpx.Success(c, http.StatusOK, MsgMFAVerifyRequired, MFAChallengeResponse{MFARequired: true, Challenge: session.MFAChallenge, Methods: session.MFAMethods})
		return
	}
	h.respond(c, http.StatusOK, MsgLoggedIn, session)
}

func (h *Handler) Refresh(c *gin.Context) {
	token, _ := c.Cookie(refreshCookie)
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	session, err := h.svc.Refresh(ctx, token)
	if err != nil {
		if err == ErrSessionExpired {
			setRefreshCookie(c, "", -1)
		}
		httpx.Fail(c, err)
		return
	}
	h.respond(c, http.StatusOK, MsgSessionRefreshed, session)
}

func (h *Handler) Logout(c *gin.Context) {
	token, _ := c.Cookie(refreshCookie)
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	h.svc.Logout(ctx, token)
	setRefreshCookie(c, "", -1)
	httpx.Success(c, http.StatusOK, MsgLoggedOut, nil)
}

func (h *Handler) Me(c *gin.Context) {
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	profile, err := h.svc.Profile(ctx, principal.From(c).UserID)
	if err != nil {
		httpx.Fail(c, ErrSessionExpired)
		return
	}
	httpx.Success(c, http.StatusOK, MsgProfileFetched, profile)
}

func (h *Handler) respond(c *gin.Context, status int, message string, s *Session) {
	setRefreshCookie(c, s.RefreshToken, int(auth.RefreshTTL.Seconds()))
	httpx.Success(c, status, message, AuthResponse{AccessToken: s.AccessToken, ExpiresIn: int(auth.AccessTTL.Seconds()), User: s.User, StepUpToken: s.StepUpToken})
}

func setRefreshCookie(c *gin.Context, token string, maxAge int) {
	secure := c.Request.TLS != nil || c.GetHeader("X-Forwarded-Proto") == "https"
	http.SetCookie(c.Writer, &http.Cookie{
		Name: refreshCookie, Value: token, Path: "/api/auth", MaxAge: maxAge,
		HttpOnly: true, Secure: secure, SameSite: http.SameSiteStrictMode,
	})
}

func (h *Handler) LoginMFA(c *gin.Context) {
	var body LoginMFARequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	session, err := h.svc.LoginMFA(ctx, &body, c.ClientIP())
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	h.respond(c, http.StatusOK, MsgLoggedIn, session)
}

func (h *Handler) LoginRecovery(c *gin.Context) {
	var body LoginRecoveryRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	session, err := h.svc.LoginRecovery(ctx, &body, c.ClientIP())
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	h.respond(c, http.StatusOK, MsgLoggedIn, session)
}

func (h *Handler) LoginPasskeyBegin(c *gin.Context) {
	var body LoginChallengeRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	options, err := h.svc.LoginPasskeyBegin(ctx, &body)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgPasskeyOptions, options)
}

func (h *Handler) LoginPasskeyFinish(c *gin.Context) {
	var body LoginPasskeyRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	session, err := h.svc.LoginPasskeyFinish(ctx, &body, c.ClientIP())
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	h.respond(c, http.StatusOK, MsgLoggedIn, session)
}

func (h *Handler) StepUpWithCode(c *gin.Context) {
	var body StepUpCodeRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	out, err := h.svc.StepUpWithCode(ctx, principal.From(c), body.Code)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgStepUpDone, out)
}

func (h *Handler) MFAStatus(c *gin.Context) {
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	st, err := h.svc.MFAStatus(ctx, principal.From(c))
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgMFAStatus, st)
}

func (h *Handler) MFASetup(c *gin.Context) {
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	out, err := h.svc.MFASetup(ctx, principal.From(c))
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgMFASetup, out)
}

func (h *Handler) MFAEnable(c *gin.Context) {
	var body MFACodeRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	codes, err := h.svc.MFAEnable(ctx, principal.From(c), body.Code)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgMFAEnabled, RecoveryCodesResponse{RecoveryCodes: codes})
}

func (h *Handler) MFADisable(c *gin.Context) {
	var body MFADisableRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	if err := h.svc.MFADisable(ctx, principal.From(c), &body); err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgMFADisabled, nil)
}

func (h *Handler) MFARegenerate(c *gin.Context) {
	var body MFACodeRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout)
	defer cancel()
	codes, err := h.svc.MFARegenerate(ctx, principal.From(c), body.Code)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgMFARegenerated, RecoveryCodesResponse{RecoveryCodes: codes})
}
