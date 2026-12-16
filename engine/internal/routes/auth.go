package routes

import (
	"time"

	"github.com/gin-gonic/gin"

	"vaultly/internal/middleware"
)

func registerAuth(api *gin.RouterGroup, h Handlers, m *middleware.Set) {
	api.POST("/auth/register", m.Limit("register", 10, time.Hour, middleware.ByIP), h.User.Register)
	api.POST("/auth/login", m.Limit("login", 10, time.Minute, middleware.ByIP), h.User.Login)
	api.POST("/auth/login/mfa", m.Limit("login-mfa", 10, time.Minute, middleware.ByIP), h.User.LoginMFA)
	api.POST("/auth/login/recovery", m.Limit("login-recovery", 10, time.Minute, middleware.ByIP), h.User.LoginRecovery)
	// begin + finish make one attempt, so 20 requests a minute is 10 passkey tries
	api.POST("/auth/login/passkey/begin", m.Limit("login-passkey", 20, time.Minute, middleware.ByIP), h.User.LoginPasskeyBegin)
	api.POST("/auth/login/passkey/finish", m.Limit("login-passkey", 20, time.Minute, middleware.ByIP), h.User.LoginPasskeyFinish)
	api.POST("/auth/refresh", m.Limit("refresh", 60, time.Minute, middleware.ByIP), h.User.Refresh)
	api.POST("/auth/logout", h.User.Logout)
	api.GET("/invites/:token", m.Limit("invite", 30, time.Minute, middleware.ByIP), h.Invite.Preview)
}

func registerAccount(u *gin.RouterGroup, h Handlers, m *middleware.Set) {
	u.GET("/me", h.User.Me)
	u.GET("/me/mfa", h.User.MFAStatus)
	u.POST("/me/mfa/setup", h.User.MFASetup)
	u.POST("/me/mfa/enable", h.User.MFAEnable)
	u.POST("/me/mfa/disable", h.User.MFADisable)
	u.POST("/me/mfa/recovery-codes", h.User.MFARegenerate)

	// Passkeys. Adding, removing and new recovery codes need a fresh second factor (StepUp) once the
	// account has a passkey, so a stolen session can't swap in the thief's own passkey.
	pk := m.Limit("passkey", 20, time.Minute, middleware.ByUser)
	u.GET("/me/passkeys", h.Passkey.List)
	u.POST("/me/passkeys/register/begin", pk, m.StepUp(), h.Passkey.RegisterBegin)
	u.POST("/me/passkeys/register/finish", pk, h.Passkey.RegisterFinish)
	u.DELETE("/me/passkeys/:id", pk, m.StepUp(), h.Passkey.Delete)
	u.POST("/me/passkeys/recovery-codes", pk, m.StepUp(), h.Passkey.RegenerateRecoveryCodes)

	// Step-up: re-verify to get a 5-minute token for the X-Step-Up header.
	su := m.Limit("step-up", 20, time.Minute, middleware.ByUser)
	u.POST("/me/step-up/begin", su, h.Passkey.StepUpBegin)
	u.POST("/me/step-up/finish", su, h.Passkey.StepUpFinish)
	u.POST("/me/step-up/code", m.Limit("step-up-code", 10, time.Minute, middleware.ByUser), h.User.StepUpWithCode)
	u.GET("/me/tokens", h.Token.ListPersonal)
	u.POST("/me/tokens", h.Token.CreatePersonal)
	u.DELETE("/me/tokens/:tid", h.Token.RevokePersonal)
	u.POST("/invites/:token/accept", h.Invite.Accept)
}
