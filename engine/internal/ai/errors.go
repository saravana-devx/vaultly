package ai

import (
	"errors"

	"vaultly/internal/apperr"
)

var (
	ErrQuestionTooShort = apperr.Invalid(MsgQuestionTooShort)
	ErrQueryTooShort    = apperr.Invalid(MsgQueryTooShort)
	ErrNotAuditAdmin    = apperr.Forbidden(MsgNotAuditAdmin)
	ErrNotUnderstood    = apperr.Invalid(MsgNotUnderstood)
	ErrInvalidRange     = apperr.Invalid(MsgInvalidRange)
	ErrInvalidLimit     = apperr.Invalid(MsgInvalidLimit)
	// ErrBusy means a provider's rate limit or quota is used up.
	ErrBusy = apperr.Upstream(MsgBusy)
)

// ErrNotMigrated is a setup error, seen at startup and never by an API client.
var ErrNotMigrated = errors.New("ai: table doc_chunks is missing: the database needs the pgvector extension (see deploy/postgres/Dockerfile)")
