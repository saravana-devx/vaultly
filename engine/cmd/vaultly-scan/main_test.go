package main

import (
	"bytes"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

const awsID = "AKIAIOSFODNN7EXAMPLE" // from the AWS documentation

func scan(t *testing.T, stdin string, args ...string) (int, string, string) {
	t.Helper()
	var out, errs bytes.Buffer
	code := run(args, strings.NewReader(stdin), &out, &errs)
	if strings.Contains(out.String()+errs.String(), awsID) {
		t.Error("the output holds the secret")
	}
	return code, out.String(), errs.String()
}

func write(t *testing.T, dir, name, content string) string {
	t.Helper()
	p := filepath.Join(dir, name)
	if err := os.WriteFile(p, []byte(content), 0o600); err != nil {
		t.Fatal(err)
	}
	return p
}

func TestExitCodes(t *testing.T) {
	dir := t.TempDir()
	high := write(t, dir, "high.env", "PORT=1\nAWS="+awsID+"\n")
	low := write(t, dir, "low.env", "password=changeme123\n")
	clean := write(t, dir, "clean.env", "PORT=1\n")
	binary := write(t, dir, "logo.png", "\x89PNG\x00"+awsID)
	for name, tc := range map[string]struct {
		args []string
		code int
		out  string
	}{
		"clean":             {[]string{clean}, 0, "1 files scanned: 0 high, 0 medium, 0 low"},
		"high":              {[]string{clean, high}, 1, "high.env:2  high    AWS access key ID  AKIA********"},
		"low only":          {[]string{low}, 0, "1 low"},
		"low, stricter":     {[]string{"-fail-on", "low", low}, 1, "low.env:1"},
		"binary is skipped": {[]string{binary}, 0, "0 files scanned"},
		"missing file":      {[]string{filepath.Join(dir, "nope"), high}, 2, "high.env:2"},
		"no files":          {nil, 2, ""},
		"bad severity":      {[]string{"-fail-on", "huge", clean}, 2, ""},
		"files and staged":  {[]string{"-staged", clean}, 2, ""},
	} {
		if code, out, errs := scan(t, "", tc.args...); code != tc.code || !strings.Contains(out, tc.out) {
			t.Errorf("%s: exit %d, want %d\n%s%s", name, code, tc.code, out, errs)
		}
	}
	if code, out, _ := scan(t, "AWS="+awsID, "-"); code != 1 || !strings.Contains(out, "-:1") {
		t.Errorf("stdin: exit %d, %s", code, out)
	}
}

// The hook must look at what will be committed, not at what is in the folder.
func TestStaged(t *testing.T) {
	if _, err := exec.LookPath("git"); err != nil {
		t.Skip("git is not installed")
	}
	dir := t.TempDir()
	t.Chdir(dir)
	for _, v := range []string{"GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE"} { // set when a hook runs the tests
		t.Setenv(v, "")
		os.Unsetenv(v)
	}
	mustGit := func(args ...string) {
		if out, err := exec.Command("git", args...).CombinedOutput(); err != nil {
			t.Fatalf("git %v: %s", args, out)
		}
	}
	mustGit("init", "-q")
	write(t, dir, "a file.env", "AWS="+awsID)
	write(t, dir, "unstaged.env", "AWS="+awsID)
	mustGit("add", "a file.env")
	write(t, dir, "a file.env", "AWS=removed but not staged")
	if code, out, errs := scan(t, "", "-staged"); code != 1 || !strings.Contains(out, "a file.env:1") || strings.Contains(out, "unstaged") {
		t.Errorf("exit %d\n%s%s", code, out, errs)
	}
	mustGit("add", "a file.env")
	if code, out, _ := scan(t, "", "-staged"); code != 0 {
		t.Errorf("after the fix: exit %d\n%s", code, out)
	}
}
