package agenttoken

import "vaultly/internal/apperr"

var (
	ErrNeedSession      = apperr.Forbidden(MsgNeedSession)
	ErrInvalidAgentName = apperr.Invalid(MsgInvalidAgentName)
	ErrReasonRequired   = apperr.Invalid(MsgReasonRequired)
	ErrSecretNotFound   = apperr.NotFound(MsgSecretNotFound)
	ErrOneTarget        = apperr.Invalid(MsgOneTarget)
	ErrWrongEnvironment = apperr.Invalid(MsgWrongEnvironment)
	ErrNotFound         = apperr.NotFound(MsgNotFound)
	ErrNotActive        = apperr.Conflict(MsgNotActive)

	ErrInvalidToken  = apperr.Unauthorized(MsgInvalidToken)
	ErrTokenUsed     = apperr.Unauthorized(MsgTokenUsed)
	ErrTokenExpired  = apperr.Unauthorized(MsgTokenExpired)
	ErrTokenRevoked  = apperr.Unauthorized(MsgTokenRevoked)
	ErrWrongScope    = apperr.Forbidden(MsgWrongScope)
	ErrSecretExpired = apperr.Gone(MsgSecretExpired)
	ErrLoginFailed   = apperr.Upstream(MsgLoginFailed)
	ErrLoginNotEnded = apperr.Upstream(MsgLoginNotEnded)
)

// denyReasons are the audit log's words for each refusal of a known token.
var denyReasons = map[error]string{
	ErrTokenUsed:     "already_used",
	ErrTokenExpired:  "expired",
	ErrTokenRevoked:  "revoked",
	ErrWrongScope:    "wrong_scope",
	ErrSecretExpired: "secret_expired",
	ErrLoginFailed:   "login_failed",
}
