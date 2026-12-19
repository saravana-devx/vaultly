package scanner

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
)

// Obviously fake values. Those with a provider's exact shape are put together here, so that this file
// doesn't set off other scanners, such as GitHub's push protection.
var (
	fill      = strings.Repeat("Fake0Test1", 30)
	awsID     = "AKIAIOSFODNN7EXAMPLE" // from the AWS documentation
	awsSecret = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
	github    = "ghp" + "_" + fill[:36]
	githubPAT = "github" + "_pat_" + fill[:60]
	slack     = "xoxb" + "-123456789012-" + fill[:24]
	stripe    = "sk" + "_live_" + fill[:24]
	google    = "AIza" + fill[:35]
	groq      = "gsk" + "_" + fill[:52]
	vaultly   = "vst" + "_" + fill[:43]
	jwt       = "eyJhbGciOiJIUzI1NiJ9." + "eyJzdWIiOiJ0ZXN0In0." + fill[:43]
	pemHeader = "-----BEGIN RSA " + "PRIVATE KEY-----"
	random    = "q7Zr2Kx9Lm4Vt8Wb3Nc6"
)

func TestEachRuleDetects(t *testing.T) {
	for name, tc := range map[string]struct {
		line, rule string
		severity   Severity
		secret     string
	}{
		"aws id":               {"aws_access_key_id = " + awsID, "aws_access_key_id", High, awsID},
		"aws secret":           {"AWS_SECRET_ACCESS_KEY=" + awsSecret, "aws_secret_access_key", High, awsSecret},
		"aws secret json":      {`"SecretAccessKey": "` + awsSecret + `",`, "aws_secret_access_key", High, awsSecret},
		"github":               {"curl -H 'Authorization: token " + github + "'", "github_token", High, github},
		"github oauth":         {"gho" + github[3:], "github_token", High, "gho" + github[3:]},
		"github fine-grained":  {"x=" + githubPAT, "github_token", High, githubPAT},
		"slack":                {"SLACK=" + slack, "slack_token", High, slack},
		"stripe":               {`stripe.New("` + stripe + `")`, "stripe_live_key", High, stripe},
		"google":               {"key=" + google, "google_api_key", High, google},
		"groq":                 {"GROQ_API_KEY=" + groq, "ai_provider_key", High, groq},
		"vaultly":              {"VAULTLY_TOKEN=" + vaultly, "vaultly_token", High, vaultly},
		"private key":          {pemHeader, "private_key", High, pemHeader},
		"pkcs8 key in a value": {`KEY="` + strings.Replace(pemHeader, "RSA ", "", 1) + `\nMIIE"`, "private_key", High, "MIIE"},
		"jwt":                  {"Authorization: Bearer " + jwt, "jwt", Medium, jwt},
		"database url":         {"DATABASE_URL=postgres://app:hunter22xyz@db.internal:5432/app", "database_url", High, "hunter22xyz"},
		"mongo url":            {"mongodb+srv://app:hunter22xyz@cluster0.example.net/app", "database_url", High, "hunter22xyz"},
		"redis without a user": {"redis://:hunter22xyz@cache.internal:6379", "database_url", High, "hunter22xyz"},
		"local database url":   {"postgres://app:hunter22xyz@localhost:5432/app", "database_url", Low, "hunter22xyz"},
		"env secret":           {"JWT_SECRET=" + random, "sensitive_assignment", Medium, random},
		"quoted in code":       {`const apiKey = "` + random + `";`, "sensitive_assignment", Medium, random},
		"yaml":                 {"  db_password: '" + random + "'", "sensitive_assignment", Medium, random},
		"hex":                  {"session_secret=9f86d081884c7d659a2feaa0c55ad015", "sensitive_assignment", Medium, "9f86d081884c7d659a2feaa0c55ad015"},
		"short but mixed":      {"PASSWORD=Tr0ub4dor&3", "sensitive_assignment", Medium, "Tr0ub4dor&3"},
		"weak password":        {"password=changeme123", "sensitive_assignment", Low, "changeme123"},
		"weak, in Markdown":    {"use `password=changeme123`.", "sensitive_assignment", Low, "changeme123"},
		"weak, in a string":    {`"password=changeme123\n"`, "sensitive_assignment", Low, "changeme123"},
	} {
		t.Run(name, func(t *testing.T) {
			out := Scan("# first line\n" + tc.line + "\n")
			if len(out.Findings) != 1 {
				t.Fatalf("got %d findings: %+v", len(out.Findings), out.Findings)
			}
			f := out.Findings[0]
			if f.Rule != tc.rule || f.Severity != tc.severity || f.Line != 2 || f.Type == "" || f.Fix == "" {
				t.Errorf("got %+v, want rule %s, severity %s, line 2", f, tc.rule, tc.severity)
			}
			if raw, _ := json.Marshal(out); strings.Contains(string(raw), tc.secret) {
				t.Errorf("the result holds the secret: %s", raw)
			}
		})
	}
}

func TestCleanLines(t *testing.T) {
	for _, line := range []string{
		"", "PORT=8080", "APP_URL=https://app.example.com/login", "NODE_ENV=production",
		"password=changeme", "password: string", "PASSWORD=", `password = ""`, // no digit, or no value
		"DB_PASSWORD=${DB_PASSWORD}", "API_KEY=<your-key-1>", "TOKEN=your-token-12345678", "SECRET=xxxxxxxx1", "SECRET=********",
		"token := os.Getenv(\"VAULTLY_TOKEN_2\")", "const token = response.data2.access_token", "password = hash(input1)",
		"token_id=3f2b8c1e-9d4a-4e6f-8a7b-1c2d3e4f5a6b", "password_min_length: 123456", "SECRET_FILE=/run/secrets/db1",
		"postgres://app:${DB_PASSWORD}@db.internal/app", "postgres://db.internal:5432/app",
		`toast("Token created. Copy it now, it will not be shown again 1")`,
		"-----BEGIN PUBLIC KEY-----", "sk_test_" + fill[:24], "commit 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b",
	} {
		if out := Scan(line); len(out.Findings) != 0 {
			t.Errorf("%q: got %+v", line, out.Findings)
		}
	}
	if out := Scan("a\nb\n"); out.Findings == nil || out.Counts != (Counts{}) {
		t.Errorf("a clean file must give an empty list: %+v", out)
	}
}

func TestMask(t *testing.T) {
	for in, want := range map[string]string{
		awsID: "AKIA********", "changeme123": "cha********", "abcdef": "ab********", "ab": "********", "": "********",
		"пароль-очень-длинный": "паро********", // counts characters, not bytes
	} {
		if got := mask(in); got != want {
			t.Errorf("mask(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestEntropy(t *testing.T) {
	for in, want := range map[string]float64{"": 0, "aaaa": 0, "abab": 1, "abcd": 2, "01234567": 3} {
		if got := entropy(in); got != want {
			t.Errorf("entropy(%q) = %v, want %v", in, got, want)
		}
	}
	if entropy(random) < 4 || entropy("changeme123") > 3.5 {
		t.Errorf("random %.2f, word %.2f", entropy(random), entropy("changeme123"))
	}
}

func TestManyFindings(t *testing.T) {
	out := Scan(strings.Join([]string{"A=" + awsID + " B=" + github, "\r", "password=changeme123\r", "JWT_SECRET=" + random + " # " + IgnoreComment, pemHeader}, "\n"))
	lines := []int{}
	for _, f := range out.Findings {
		lines = append(lines, f.Line)
	}
	if len(lines) != 4 || lines[0] != 1 || lines[1] != 1 || lines[2] != 3 || lines[3] != 5 || out.Counts != (Counts{High: 3, Low: 1}) || out.Ignored != 1 {
		t.Errorf("lines %v, counts %+v, ignored %d", lines, out.Counts, out.Ignored)
	}
	out = Scan(strings.Repeat(awsID+"\n", maxFindings+20))
	if len(out.Findings) != maxFindings || !out.Truncated || out.Counts.High != maxFindings+20 {
		t.Errorf("%d findings, truncated %v, counts %+v", len(out.Findings), out.Truncated, out.Counts)
	}
}

type fakeLLM struct {
	calls        int
	system, user string
	err          error
}

func (f *fakeLLM) Chat(_ context.Context, system, user string) (string, error) {
	f.calls++
	f.system, f.user = system, user
	return "Fix the AWS key first.", f.err
}

func TestSummarySeesOnlyKindsAndCounts(t *testing.T) {
	llm := &fakeLLM{}
	content := "A=" + awsID + "\nB=" + awsID + "\npassword=changeme123\n"
	out, err := NewService(llm).Scan(context.Background(), content)
	if err != nil || out.RiskSummary != "Fix the AWS key first." {
		t.Fatalf("got %+v, %v", out, err)
	}
	if want := "AWS access key ID: 2 (high)\nSecret in an assignment: 1 (low)\n"; llm.user != want {
		t.Errorf("the model was sent %q, want %q", llm.user, want)
	}
	if strings.Contains(llm.system+llm.user, "AKIA") || strings.Contains(llm.system+llm.user, "cha") && strings.Contains(llm.user, "***") {
		t.Error("the model was sent a preview")
	}
	llm.calls = 0
	if _, err := NewService(llm).Scan(context.Background(), "PORT=1"); err != nil || llm.calls != 0 {
		t.Errorf("a clean file must not call the model: %d calls, %v", llm.calls, err)
	}
	llm.err = errors.New("down")
	if out, err := NewService(llm).Scan(context.Background(), content); err != nil || out.RiskSummary != "" || len(out.Findings) != 3 {
		t.Errorf("a failed summary must not fail the scan: %+v, %v", out, err)
	}
}

func post(body string) *httptest.ResponseRecorder {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.POST("/scanner/scan", NewHandler(NewService(nil)).Scan)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, httptest.NewRequest(http.MethodPost, "/scanner/scan", strings.NewReader(body)))
	return w
}

func body(content string) string {
	b, _ := json.Marshal(ScanRequest{Filename: ".env", Content: content})
	return string(b)
}

func TestHandler(t *testing.T) {
	var logs bytes.Buffer
	log.SetOutput(&logs)
	defer log.SetOutput(os.Stderr)
	line := "PORT=8080 and some more text\n"
	full := strings.Repeat(line, MaxContent/len(line)+1)[:MaxContent]
	for name, tc := range map[string]struct {
		body string
		code int
		want string
	}{
		"findings":         {body("AWS=" + awsID), 200, `"preview":"AKIA********"`},
		"clean":            {body("PORT=8080"), 200, `"findings":[]`},
		"exactly 200 KB":   {body(full), 200, `"findings":[]`},
		"1 byte over":      {body(full + "x"), 413, "at most 200 KB"},
		"huge body":        {body(strings.Repeat(line, 100_000)), 413, "at most 200 KB"},
		"escaped 200 KB":   {body(strings.Repeat("\x01", MaxContent)), 200, `"findings":[]`},
		"no body":          {"", 400, "request body is required"},
		"missing filename": {`{"content":"x"}`, 400, "Filename"},
		"empty content":    {`{"filename":".env","content":""}`, 400, "Content"},
		"not json":         {`{"filename":".env","content":"` + awsID, 400, "Invalid Request Body"},
		"wrong type":       {`{"filename":".env","content":5}`, 400, "must be a string"},
	} {
		w := post(tc.body)
		if w.Code != tc.code || !strings.Contains(w.Body.String(), tc.want) {
			t.Errorf("%s: got %d %.200s, want %d with %q", name, w.Code, w.Body.String(), tc.code, tc.want)
		}
		if strings.Contains(w.Body.String(), awsID) {
			t.Errorf("%s: the answer repeats the secret", name)
		}
	}
	if logs.Len() != 0 {
		t.Errorf("something was logged: %s", logs.String())
	}
}

// The input is untrusted, so no content may make the patterns slow.
func TestHostileInputIsFast(t *testing.T) {
	for name, unit := range map[string]string{"many weak ones": "pwd=abc123 ", "many keys": awsID + " ", "words": "password", "dots": "a.b-", "assignments": "token=a1 ", "urls": "postgres://a:b", "jwt": "eyJ", "quotes": `pwd="`, "dashes": "-----BEGIN "} {
		start := time.Now()
		Scan(strings.Repeat(unit, MaxContent/len(unit)))
		if d := time.Since(start); d > 5*time.Second {
			t.Errorf("%s took %v", name, d)
		}
	}
}
