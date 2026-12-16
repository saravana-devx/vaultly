package config

import (
	"reflect"
	"strings"
	"testing"
)

func webauthnConfig(t *testing.T, env map[string]string) (*Config, error) {
	t.Helper()
	base := map[string]string{
		"JWT_SECRET": strings.Repeat("x", 32), "MASTER_KEY": "k", "KEY_PROVIDER": "local",
		"APP_URL": "", "CORS_ORIGINS": "", "WEBAUTHN_RP_ID": "", "WEBAUTHN_ORIGINS": "", "WEBAUTHN_RP_NAME": "",
	}
	for k, v := range env {
		base[k] = v
	}
	for k, v := range base {
		t.Setenv(k, v)
	}
	return Load()
}

func TestWebAuthnDevDefaultsToLocalhost(t *testing.T) {
	c, err := webauthnConfig(t, nil)
	if err != nil {
		t.Fatal(err)
	}
	if c.WebAuthnRPID != "localhost" || c.WebAuthnRPName != "Vaultly" {
		t.Fatalf("rp = %q %q", c.WebAuthnRPID, c.WebAuthnRPName)
	}
	want := []string{"http://localhost:3000", "http://localhost:5173"}
	if !reflect.DeepEqual(c.WebAuthnOrigins, want) {
		t.Fatalf("origins = %v, want %v", c.WebAuthnOrigins, want)
	}
}

func TestWebAuthnProductionFollowsAppURL(t *testing.T) {
	c, err := webauthnConfig(t, map[string]string{"APP_URL": "https://vault.example.com/", "CORS_ORIGINS": "https://vault.example.com"})
	if err != nil {
		t.Fatal(err)
	}
	if c.WebAuthnRPID != "vault.example.com" || !reflect.DeepEqual(c.WebAuthnOrigins, []string{"https://vault.example.com"}) {
		t.Fatalf("got %q %v", c.WebAuthnRPID, c.WebAuthnOrigins)
	}
}

func TestWebAuthnParentDomainCoversSubdomains(t *testing.T) {
	c, err := webauthnConfig(t, map[string]string{"WEBAUTHN_RP_ID": "example.com", "WEBAUTHN_ORIGINS": "https://vault.example.com, https://example.com"})
	if err != nil {
		t.Fatal(err)
	}
	if c.WebAuthnRPID != "example.com" || len(c.WebAuthnOrigins) != 2 {
		t.Fatalf("got %q %v", c.WebAuthnRPID, c.WebAuthnOrigins)
	}
}

func TestWebAuthnRefusesBadSettings(t *testing.T) {
	cases := map[string]map[string]string{
		"ip address":       {"APP_URL": "https://203.0.113.7"},
		"origin off rp id": {"WEBAUTHN_RP_ID": "example.com", "WEBAUTHN_ORIGINS": "https://evil.com"},
		"look-alike host":  {"WEBAUTHN_RP_ID": "example.com", "WEBAUTHN_ORIGINS": "https://notexample.com"},
		"plain http":       {"WEBAUTHN_RP_ID": "example.com", "WEBAUTHN_ORIGINS": "http://example.com"},
	}
	for name, env := range cases {
		if _, err := webauthnConfig(t, env); err == nil {
			t.Errorf("%s: want an error", name)
		}
	}
}
