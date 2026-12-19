package agentrun

import "vaultly/internal/apperr"

var (
	ErrOff           = apperr.NotFound(MsgOff)
	ErrUnreachable   = apperr.Upstream(MsgUnreachable)
	ErrRunNotFound   = apperr.NotFound(MsgRunNotFound)
	ErrNotWaiting    = apperr.Conflict(MsgNotWaiting)
	ErrQuestionShort = apperr.Invalid(MsgQuestionShort)
)
