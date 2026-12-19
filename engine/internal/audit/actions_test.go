package audit

import (
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
)

// Every action name written in the engine's code must be in Actions, and the other way round.
func TestActionsMatchTheCode(t *testing.T) {
	re := regexp.MustCompile(`"((?:agent|audit|auth|change|dynamic|environment|integration|member|org|project|secret|token|webhook)\.[a-z_]+)"`)
	used := map[string]bool{}
	err := filepath.WalkDir("..", func(path string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(path, ".go") || strings.HasSuffix(path, "_test.go") || d.Name() == "actions.go" {
			return err
		}
		src, err := os.ReadFile(path)
		for _, m := range re.FindAllStringSubmatch(string(src), -1) {
			used[m[1]] = true
		}
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	delete(used, fMetadata) // a sealed-field name, not an action
	for a := range used {
		if !ValidAction(a) {
			t.Errorf("%s is recorded but missing from Actions", a)
		}
	}
	for _, a := range Actions {
		if !used[a] {
			t.Errorf("%s is in Actions but never recorded", a)
		}
	}
	if !slices.IsSorted(Actions) {
		t.Error("Actions is not sorted")
	}
}
