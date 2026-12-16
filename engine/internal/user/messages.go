package user

const (
	MsgRegistered         = "Account created"
	MsgLoggedIn           = "Signed in"
	MsgSessionRefreshed   = "Session refreshed"
	MsgLoggedOut          = "Signed out"
	MsgProfileFetched     = "Profile fetched"
	MsgEmailTaken         = "An account with this email already exists"
	MsgInvalidEmail       = "Enter a valid email address"
	MsgNameRequired       = "Name is required"
	MsgInvalidCredentials = "Invalid email or password"
	MsgNoSession          = "No session"
	MsgSessionExpired     = "Session expired"
	MsgUserNotFound       = "No user with that email. Ask them to sign up first"

	MsgMFAStatus           = "Two-factor status fetched"
	MsgMFASetup            = "Scan the QR code, then confirm with a code"
	MsgMFAEnabled          = "Two-factor sign-in is on. Save your recovery codes now"
	MsgMFADisabled         = "Two-factor sign-in is off"
	MsgMFARegenerated      = "New recovery codes created. The old ones no longer work"
	MsgInvalidMFACode      = "That code is not valid"
	MsgMFAChallengeExpired = "Sign-in timed out. Enter your password again"
	MsgMFANotEnabled       = "Two-factor sign-in is not on"
	MsgMFAAlreadyOn        = "Two-factor sign-in is already on"
	MsgMFANoSetup          = "Start setup first"
	MsgMFANeedSession      = "Sign in with your password to change two-factor settings"
	MsgWrongPassword       = "Wrong password"

	MsgMFAVerifyRequired = "Confirm it's you to finish signing in"
	MsgPasskeyOptions    = "Confirm with your passkey"
	MsgInvalidRecovery   = "That recovery code is not valid or was already used"
	MsgStepUpDone        = "Verified. Sensitive actions are unlocked for 5 minutes"
)
