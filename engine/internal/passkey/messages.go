package passkey

const (
	MsgRegisterOptions = "Follow your browser's prompt to create the passkey"
	MsgPasskeyAdded    = "Passkey added"
	MsgPasskeyAddedRC  = "Passkey added. Save your recovery codes now"
	MsgPasskeysFetched = "Passkeys fetched"
	MsgPasskeyRemoved  = "Passkey removed"
	MsgStepUpOptions   = "Confirm it's you with your passkey"
	MsgStepUpDone      = "Verified. Sensitive actions are unlocked for 5 minutes"
	MsgRecoveryCodes   = "New recovery codes created. The old ones no longer work"

	MsgPasskeyNotFound = "Passkey not found"
	MsgNoPasskeys      = "You have no passkeys"
	MsgCeremonyExpired = "The passkey request expired. Try again"
	MsgPasskeyRejected = "The passkey could not be verified. Try again"
	MsgPasskeyCloned   = "This passkey looks copied and was refused. Remove it and add a new one"
	MsgLastPasskey     = "This is your only passkey. Add another passkey, or create recovery codes, before removing it"
	MsgNameRequired    = "Give the passkey a name"
	MsgTooMany         = "You can have at most 10 passkeys. Remove one first"
	MsgNeedSession     = "Sign in with your password to manage passkeys"
)
