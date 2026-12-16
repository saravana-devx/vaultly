package passkey

import "encoding/json"

// RegisterFinishRequest carries the browser's navigator.credentials.create() result,
// with every binary field base64url-encoded (the WebAuthn JSON format).
type RegisterFinishRequest struct {
	Name       string          `json:"name" binding:"required,max=64"`
	Credential json.RawMessage `json:"credential" binding:"required"`
}

// AssertionRequest carries a navigator.credentials.get() result.
type AssertionRequest struct {
	Credential json.RawMessage `json:"credential" binding:"required"`
}

type RegisterFinishResponse struct {
	Passkey Passkey `json:"passkey"`
	// Set only when this passkey turned two-factor on and the account had no recovery codes yet. Shown once.
	RecoveryCodes []string `json:"recovery_codes,omitempty"`
}

type StepUpResponse struct {
	StepUpToken string `json:"step_up_token"`
	ExpiresIn   int    `json:"expires_in"`
}

type RecoveryCodesResponse struct {
	RecoveryCodes []string `json:"recovery_codes"`
}
