package ai

const (
	MsgAnswered = "Question answered"
	MsgStatus   = "Assistant status fetched"
	MsgSearched = "Audit log searched"

	MsgBusy             = "The assistant is busy. Try again in a minute"
	MsgQuestionTooShort = "Question must be at least 3 characters"

	MsgQueryTooShort = "Query must be at least 3 characters"
	MsgNotAuditAdmin = "requires admin role"
	MsgNotUnderstood = "Could not turn that into an audit search. Try something like: who revealed prod secrets in the last 7 days? Name people by email address."
	MsgUnknownAction = "Unknown action %q"
	MsgUnknownEnv    = "Unknown environment %q"
	MsgInvalidActor  = "Actor %q must be an email address or a user id"
	MsgInvalidTime   = "%s %q must be a relative time like 7d, or a date like 2026-12-01"
	MsgUnknownZone   = "Unknown timezone %q"
	MsgInvalidRange  = "from must be before to"
	MsgInvalidLimit  = "limit must be at least 1"

	// AnswerNoMatch is the answer when no documentation is indexed. The model is not called.
	AnswerNoMatch = "I could not find this in the Vaultly docs."
)
