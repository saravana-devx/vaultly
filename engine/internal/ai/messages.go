package ai

const (
	MsgAnswered = "Question answered"
	MsgStatus   = "Assistant status fetched"

	MsgBusy             = "The assistant is busy. Try again in a minute"
	MsgQuestionTooShort = "Question must be at least 3 characters"

	// AnswerNoMatch is the answer when no documentation is indexed. The model is not called.
	AnswerNoMatch = "I could not find this in the Vaultly docs."
)
