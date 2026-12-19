package config

import (
	"fmt"
	"net"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	Port         string
	DatabaseURL  string
	RedisURL     string
	KafkaBrokers []string
	AuditTopic   string
	MasterKey    string // base64, 32 bytes: the local KEK (required for KEY_PROVIDER=local, legacy fallback for openbao)
	JWTSecret    string
	CORSOrigins  []string

	AppURL string

	// Passkeys (WebAuthn). RPID is the domain passkeys are bound to; origins are the exact page
	// origins allowed to use them. Derived from APP_URL and CORS_ORIGINS unless set.
	WebAuthnRPID    string
	WebAuthnRPName  string
	WebAuthnOrigins []string

	SMTPHost string
	SMTPPort string
	SMTPUser string
	SMTPPass string
	SMTPFrom string

	WebhookAllowPrivate bool
	RateLimiterURL      string

	KeyProvider  string // local | openbao
	BaoAddr      string
	BaoToken     string
	BaoTokenFile string
	BaoMount     string
	BaoKey       string
	KeyCacheTTL  time.Duration

	AI AI

	AgentURL         string // the report agent (agents/db-report-bot); empty = no AI agents page
	AgentSampleDBURL string // admin login of the sample reports database, offered as a ready-made dynamic secret
}

func Load() (*Config, error) {
	c := &Config{
		Port:        get("PORT", "8080"),
		DatabaseURL: get("DATABASE_URL", "postgres://vaultly:vaultly@localhost:5432/vaultly?sslmode=disable"),
		RedisURL:    get("REDIS_URL", "redis://localhost:6379/0"),
		AuditTopic:  get("KAFKA_AUDIT_TOPIC", "vaultly.audit"),
		MasterKey:   os.Getenv("MASTER_KEY"),
		JWTSecret:   os.Getenv("JWT_SECRET"),
		AppURL:      strings.TrimRight(get("APP_URL", "http://localhost:3000"), "/"),
		SMTPHost:    os.Getenv("SMTP_HOST"),
		SMTPPort:    get("SMTP_PORT", "587"),
		SMTPUser:    os.Getenv("SMTP_USER"),
		SMTPPass:    os.Getenv("SMTP_PASS"),
		SMTPFrom:    get("SMTP_FROM", "no-reply@vaultly.local"),

		WebhookAllowPrivate: os.Getenv("WEBHOOK_ALLOW_PRIVATE") == "true",
		RateLimiterURL:      os.Getenv("RATELIMITER_URL"),

		KeyProvider:  strings.ToLower(get("KEY_PROVIDER", "local")),
		BaoAddr:      os.Getenv("BAO_ADDR"),
		BaoToken:     os.Getenv("BAO_TOKEN"),
		BaoTokenFile: os.Getenv("BAO_TOKEN_FILE"),
		BaoMount:     get("BAO_TRANSIT_MOUNT", "transit"),
		BaoKey:       get("BAO_KEY_NAME", "vaultly"),

		AI: LoadAI(),

		AgentURL:         strings.TrimRight(os.Getenv("AGENT_URL"), "/"),
		AgentSampleDBURL: os.Getenv("AGENT_SAMPLE_DB_URL"),
	}
	if b := os.Getenv("KAFKA_BROKERS"); b != "" {
		c.KafkaBrokers = strings.Split(b, ",")
	}
	if o := get("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000"); o != "" {
		c.CORSOrigins = strings.Split(o, ",")
	}
	if err := c.loadWebAuthn(); err != nil {
		return nil, err
	}
	ttl, err := strconv.Atoi(get("KEY_CACHE_TTL_SECONDS", "60"))
	if err != nil || ttl < 0 {
		return nil, fmt.Errorf("KEY_CACHE_TTL_SECONDS must be a non-negative integer")
	}
	c.KeyCacheTTL = time.Duration(ttl) * time.Second
	switch c.KeyProvider {
	case "local":
		if c.MasterKey == "" {
			return nil, fmt.Errorf("MASTER_KEY is required (generate with: openssl rand -base64 32)")
		}
	case "openbao":
		if c.BaoAddr == "" || (c.BaoToken == "" && c.BaoTokenFile == "") {
			return nil, fmt.Errorf("KEY_PROVIDER=openbao needs BAO_ADDR and BAO_TOKEN (or BAO_TOKEN_FILE)")
		}
	default:
		return nil, fmt.Errorf("KEY_PROVIDER must be local or openbao")
	}
	if len(c.JWTSecret) < 32 {
		return nil, fmt.Errorf("JWT_SECRET is required and must be at least 32 characters")
	}
	if c.AI.Enabled {
		if err := c.AI.Check(); err != nil {
			return nil, err
		}
	}
	return c, nil
}

// loadWebAuthn reads WEBAUTHN_RP_ID, WEBAUTHN_RP_NAME and WEBAUTHN_ORIGINS. With none set, dev gets
// RP ID "localhost" with origins http://localhost:3000 and :5173, and production gets DOMAIN from
// APP_URL=https://DOMAIN. It refuses to start on a mismatch, which would otherwise surface only as
// every passkey prompt failing in the browser.
func (c *Config) loadWebAuthn() error {
	c.WebAuthnRPName = get("WEBAUTHN_RP_NAME", "Vaultly")
	c.WebAuthnRPID = strings.ToLower(os.Getenv("WEBAUTHN_RP_ID"))
	if c.WebAuthnRPID == "" {
		u, err := url.Parse(c.AppURL)
		if err != nil || u.Hostname() == "" {
			return fmt.Errorf("APP_URL must be a URL like https://vault.example.com (or set WEBAUTHN_RP_ID)")
		}
		c.WebAuthnRPID = strings.ToLower(u.Hostname())
	}
	if net.ParseIP(c.WebAuthnRPID) != nil {
		return fmt.Errorf("WEBAUTHN_RP_ID %q is an IP address; passkeys need a domain name (use localhost in dev)", c.WebAuthnRPID)
	}
	if o := os.Getenv("WEBAUTHN_ORIGINS"); o != "" {
		c.WebAuthnOrigins = splitList(o)
	} else {
		c.WebAuthnOrigins = splitList(strings.Join(append([]string{c.AppURL}, c.CORSOrigins...), ","))
	}
	for _, o := range c.WebAuthnOrigins {
		u, err := url.Parse(o)
		if err != nil || u.Hostname() == "" {
			return fmt.Errorf("WEBAUTHN_ORIGINS: %q is not an origin like https://vault.example.com", o)
		}
		host := strings.ToLower(u.Hostname())
		if host != c.WebAuthnRPID && !strings.HasSuffix(host, "."+c.WebAuthnRPID) {
			return fmt.Errorf("WebAuthn origin %q is not on the RP ID %q (set WEBAUTHN_RP_ID / WEBAUTHN_ORIGINS)", o, c.WebAuthnRPID)
		}
		if u.Scheme != "https" && host != "localhost" {
			return fmt.Errorf("WebAuthn origin %q must use https (browsers allow plain http only on localhost)", o)
		}
	}
	return nil
}

// splitList splits a comma list, trims spaces and trailing slashes, and drops blanks and repeats.
func splitList(s string) []string {
	seen, out := map[string]bool{}, []string{}
	for _, v := range strings.Split(s, ",") {
		v = strings.TrimRight(strings.TrimSpace(v), "/")
		if v != "" && !seen[v] {
			seen[v] = true
			out = append(out, v)
		}
	}
	return out
}

func get(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}
