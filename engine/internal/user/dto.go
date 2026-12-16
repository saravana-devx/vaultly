package user

import "encoding/json"

type RegisterRequest struct {
	Name     string `json:"name" binding:"required"`
	Email    string `json:"email" binding:"required"`
	Password string `json:"password" binding:"required,min=8,max=72"`
	OrgName  string `json:"org_name"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type AuthResponse struct {
	AccessToken string  `json:"access_token"`
	ExpiresIn   int     `json:"expires_in"`
	User        Profile `json:"user"`
	// Set after a second-factor sign-in: sensitive actions need no new prompt for 5 minutes.
	StepUpToken string `json:"step_up_token,omitempty"`
}

type LoginMFARequest struct {
	Challenge string `json:"challenge" binding:"required"`
	Code      string `json:"code" binding:"required,max=32"`
}

type LoginChallengeRequest struct {
	Challenge string `json:"challenge" binding:"required"`
}

// LoginPasskeyRequest carries navigator.credentials.get()'s result, base64url-encoded.
type LoginPasskeyRequest struct {
	Challenge  string          `json:"challenge" binding:"required"`
	Credential json.RawMessage `json:"credential" binding:"required"`
}

type LoginRecoveryRequest struct {
	Challenge string `json:"challenge" binding:"required"`
	Code      string `json:"code" binding:"required,max=32"`
}

type StepUpCodeRequest struct {
	Code string `json:"code" binding:"required,max=32"`
}

type StepUpResponse struct {
	StepUpToken string `json:"step_up_token"`
	ExpiresIn   int    `json:"expires_in"`
}

type MFACodeRequest struct {
	Code string `json:"code" binding:"required,max=32"`
}

type MFADisableRequest struct {
	Password string `json:"password" binding:"required"`
	Code     string `json:"code" binding:"required,max=32"`
}

// MFAChallengeResponse is what login returns when a second factor is needed.
type MFAChallengeResponse struct {
	MFARequired bool     `json:"mfa_required"`
	Challenge   string   `json:"challenge"`
	Methods     []string `json:"methods"` // passkey, totp, recovery_code
}

type RecoveryCodesResponse struct {
	RecoveryCodes []string `json:"recovery_codes"`
}
