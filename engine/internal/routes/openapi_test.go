package routes

import (
	"os"
	"regexp"
	"slices"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"vaultly/internal/ai"
	"vaultly/internal/middleware"
)

var (
	specPath   = regexp.MustCompile(`^  (/\S*):\s*$`)
	specMethod = regexp.MustCompile(`^    (get|post|put|patch|delete):\s*$`)
	pathParam  = regexp.MustCompile(`:\w+|\{\w+\}`)
)

// Every route must be described in openapi.yml, and everything described there must exist.
func TestOpenAPIMatchesTheRoutes(t *testing.T) {
	spec, err := os.ReadFile("../../openapi.yml")
	if err != nil {
		t.Fatal(err)
	}
	described := map[string]bool{}
	inPaths, path := false, ""
	for line := range strings.Lines(string(spec)) {
		if !strings.HasPrefix(line, " ") && strings.TrimSpace(line) != "" {
			inPaths = strings.HasPrefix(line, "paths:")
		}
		if !inPaths {
			continue
		}
		if m := specPath.FindStringSubmatch(line); m != nil {
			path = pathParam.ReplaceAllString(m[1], "{}")
		} else if m := specMethod.FindStringSubmatch(line); m != nil {
			described[strings.ToUpper(m[1])+" "+path] = true
		}
	}

	// Registering needs no working handlers. AI is set because its routes exist only when it is on.
	gin.SetMode(gin.TestMode)
	r := gin.New()
	Register(r, Handlers{AI: &ai.Handler{}}, middleware.New(nil, nil, nil, nil))
	served := map[string]bool{}
	for _, route := range r.Routes() {
		served[route.Method+" "+pathParam.ReplaceAllString(route.Path, "{}")] = true
	}
	if len(served) < 50 || len(described) < 50 {
		t.Fatalf("found only %d routes and %d descriptions", len(served), len(described))
	}

	var wrong []string
	for route := range served {
		if !described[route] {
			wrong = append(wrong, route+" is missing from openapi.yml")
		}
	}
	for route := range described {
		if !served[route] {
			wrong = append(wrong, route+" is in openapi.yml but is not served")
		}
	}
	slices.Sort(wrong)
	for _, w := range wrong {
		t.Error(w)
	}
}
