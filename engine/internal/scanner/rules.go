package scanner

import (
	"regexp"
	"strings"
)

type Severity string

const (
	High   Severity = "high"
	Medium Severity = "medium"
	Low    Severity = "low"
)

// Rank orders severities. Anything that is not a severity ranks 0.
func (s Severity) Rank() int { return map[Severity]int{Low: 1, Medium: 2, High: 3}[s] }

// rule finds one kind of secret. The text matched by capture group 1, or else the whole match, is
// what the finding is about. judge, if set, sees all groups and may change the severity or drop the match.
type rule struct {
	id       string
	name     string
	severity Severity
	fix      string
	re       *regexp.Regexp
	judge    func(groups []string) (Severity, bool)
}

const (
	intoVaultly = ", then keep the new one in Vaultly instead of this file."
	fixWeak     = "If this is a real password, change it to a random one and keep it in Vaultly."
)

// rules run in order, and a later one never reports text an earlier one already did. That is why the
// general assignment rule comes last.
var rules = []rule{
	{id: "private_key", name: "Private key", severity: High,
		fix: "Create a new key pair, remove the old public key everywhere" + intoVaultly,
		re:  regexp.MustCompile(`-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----`)},
	{id: "aws_access_key_id", name: "AWS access key ID", severity: High,
		fix: "Deactivate this key in AWS IAM and create a new one" + intoVaultly,
		re:  regexp.MustCompile(`\b((?:AKIA|ASIA)[A-Z0-9]{16})\b`)},
	{id: "aws_secret_access_key", name: "AWS secret access key", severity: High,
		fix: "Deactivate this key in AWS IAM and create a new one" + intoVaultly,
		re:  regexp.MustCompile(`(?i:aws[\w.-]*secret[\w.-]*|secret_?access_?key)["']?\s*(?::=|=>|=|:)\s*["']?([A-Za-z0-9/+]{40})(?:[^A-Za-z0-9/+=]|$)`)},
	{id: "github_token", name: "GitHub token", severity: High,
		fix: "Revoke this token in GitHub under Settings, Developer settings" + intoVaultly,
		re:  regexp.MustCompile(`\b(gh[pousr]_[A-Za-z0-9]{36,255}|github_pat_[A-Za-z0-9_]{22,255})`)},
	{id: "slack_token", name: "Slack token", severity: High,
		fix: "Revoke this token in the Slack app's settings" + intoVaultly,
		re:  regexp.MustCompile(`\b(xox[abeoprs]-[A-Za-z0-9-]{10,})`)},
	{id: "stripe_live_key", name: "Stripe live key", severity: High,
		fix: "Roll this key in the Stripe dashboard" + intoVaultly,
		re:  regexp.MustCompile(`\b((?:sk|rk)_live_[A-Za-z0-9]{16,})`)},
	{id: "google_api_key", name: "Google API key", severity: High,
		fix: "Delete this key in Google Cloud or AI Studio and create a new one" + intoVaultly,
		re:  regexp.MustCompile(`\b(AIza[A-Za-z0-9_-]{35}|AQ\.[A-Za-z0-9_-]{40,})`)},
	{id: "ai_provider_key", name: "AI provider key", severity: High,
		fix: "Delete this key in the provider's console and create a new one" + intoVaultly,
		re:  regexp.MustCompile(`\b(gsk_[A-Za-z0-9]{40,}|sk-ant-[A-Za-z0-9_-]{20,}|sk-proj-[A-Za-z0-9_-]{20,})`)},
	{id: "vaultly_token", name: "Vaultly token", severity: High,
		fix: "Revoke this token in Vaultly and create a new one. Pass it to your app as VAULTLY_TOKEN, not in a file.",
		re:  regexp.MustCompile(`\b(v[sp]t_[A-Za-z0-9_-]{43})`)},
	{id: "jwt", name: "JSON Web Token", severity: Medium,
		fix: "End the session or rotate the key that signed it, if it is still valid. Never commit tokens.",
		re:  regexp.MustCompile(`\b(eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{10,})`)},
	{id: "database_url", name: "Database URL with a password", severity: High,
		fix:   "Change this database password" + intoVaultly,
		re:    regexp.MustCompile(`(?i)\b((?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?|sqlserver)://[^\s:/@"'<>]*:([^\s@"'<>]+)@([^\s/:"'?,]+)[^\s"'<>]*)`),
		judge: judgeDatabaseURL},
	{id: "sensitive_assignment", name: "Secret in an assignment", severity: Medium,
		fix:   "Rotate this value" + intoVaultly,
		re:    regexp.MustCompile(`([\w.-]*(?i:password|passwd|pwd|secret|token|api_?key|private_?key|credential)[\w.-]*)["']?\s*(?::=|=>|=|:)\s*(?:"([^"]+)"|'([^']+)'|([^\s"',;#\\\x60]+))`),
		judge: judgeAssignment},
}

// judgeDatabaseURL gets the URL, its password and its host.
func judgeDatabaseURL(g []string) (Severity, bool) {
	password, host := g[2], strings.ToLower(g[3])
	if isPlaceholder(password) {
		return "", false
	}
	if host == "localhost" || host == "127.0.0.1" || strings.EqualFold(password, "password") {
		return Low, true // a development default more often than a leak
	}
	return High, true
}

var (
	passwordName = regexp.MustCompile(`(?i)password|passwd|pwd`)
	// names that describe a secret instead of holding one: token_id, password_min_length
	describes = regexp.MustCompile(`(?i)(?:_|-|\.)(?:id|name|file|path|url|uri|ttl|type|length|len|count|limit|expiry|expires|days|seconds|prefix|field|header)s?$`)
	// response.data.token or process.env.TOKEN: code that reads a value from somewhere
	codeReference = regexp.MustCompile(`^[A-Za-z_]\w*(?:(?:\.|->|::)[A-Za-z_]\w*)+$`)
)

// judgeAssignment gets the name and the value (double-quoted, single-quoted or bare).
//
// A random-looking value is medium. A value that is not random is reported only when the name says it
// is a password and it holds a digit, as low: "password=changeme123" is a weak password that people do
// ship, while "password: string" and "password=changeme" read like code or a placeholder.
func judgeAssignment(g []string) (Severity, bool) {
	name, value, bare := g[1], g[2]+g[3]+g[4], g[4] != ""
	if describes.MatchString(name) || isPlaceholder(value) || strings.ContainsAny(value, " \t") ||
		strings.HasPrefix(value, "/") || strings.HasPrefix(value, "./") || strings.Contains(value, "://") ||
		codeReference.MatchString(value) || bare && strings.ContainsAny(value, "()[]{}") {
		return "", false
	}
	if looksRandom(value) {
		return Medium, true
	}
	if len(value) >= 6 && hasDigit(value) && passwordName.MatchString(name) {
		return Low, true
	}
	return "", false
}

var placeholderText = regexp.MustCompile(`(?i)example|placeholder|redacted|dummy|^your|^x{3,}|^<|^\$|\$\{|\$\(|\{\{|%\(`)

// isPlaceholder recognises values that stand for a secret: ${DB_PASSWORD}, <token>, your-key, ****.
func isPlaceholder(v string) bool {
	return placeholderText.MatchString(v) || strings.Trim(v, v[:1]) == ""
}
