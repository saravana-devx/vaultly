package agentrun

const (
	MsgStatus      = "Agent status fetched"
	MsgStarted     = "Report started"
	MsgApproved    = "Access approved for one use"
	MsgDenied      = "Access refused"
	MsgReuseTried  = "Old credentials tried again"
	MsgSampleAdded = "Temporary logins set up"

	MsgOff           = "The report agent is not running on this server"
	MsgUnreachable   = "The report agent did not answer. Try again in a moment"
	MsgRunNotFound   = "Report not found. Ask again"
	MsgNotWaiting    = "This report is not waiting for that"
	MsgQuestionShort = "Question must be at least 3 characters"
)
