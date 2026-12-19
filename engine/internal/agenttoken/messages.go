package agenttoken

const (
	MsgIssued  = "Agent token created. It is shown once and works once"
	MsgRevoked = "Agent token revoked"
	MsgFetched = "Secret fetched. This token can't be used again"
	MsgDone    = "Agent finished"

	MsgNeedSession      = "Sign in to approve an agent. Personal tokens can't"
	MsgInvalidAgentName = "Agent name may only use lowercase letters, digits and dashes"
	MsgReasonRequired   = "Reason is required"
	MsgSecretNotFound   = "Secret not found"
	MsgOneTarget        = "Give either secret_id or dynamic_id"
	MsgWrongEnvironment = "That secret is not in this environment"
	MsgNotFound         = "Agent token not found"
	MsgNotActive        = "Agent token is already used, expired or revoked"

	MsgInvalidToken  = "Invalid agent token"
	MsgTokenUsed     = "Agent token was already used"
	MsgTokenExpired  = "Agent token has expired"
	MsgTokenRevoked  = "Agent token was revoked"
	MsgWrongScope    = "Agent token does not cover this secret"
	MsgSecretExpired = "The secret has expired"
	MsgLoginFailed   = "Could not create a login for the agent. Approve again"
	MsgLoginNotEnded = "Could not delete the agent's login yet. It expires within a minute"
)
