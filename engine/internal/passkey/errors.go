package passkey

import "vaultly/internal/apperr"

var (
	ErrPasskeyNotFound = apperr.NotFound(MsgPasskeyNotFound)
	ErrNoPasskeys      = apperr.Invalid(MsgNoPasskeys)
	ErrCeremonyExpired = apperr.Unauthorized(MsgCeremonyExpired)
	ErrPasskeyRejected = apperr.Unauthorized(MsgPasskeyRejected)
	ErrPasskeyCloned   = apperr.Unauthorized(MsgPasskeyCloned)
	ErrLastPasskey     = apperr.Conflict(MsgLastPasskey)
	ErrNameRequired    = apperr.Invalid(MsgNameRequired)
	ErrTooMany         = apperr.Conflict(MsgTooMany)
	ErrNeedSession     = apperr.Forbidden(MsgNeedSession)
)
