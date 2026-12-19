// Command vaultly-scan looks for secrets in files before they are committed. It runs on this machine
// alone: nothing is sent anywhere, and previews are masked.
//
//	vaultly-scan .env config.yml      # scan files ("-" reads standard input)
//	vaultly-scan -staged              # scan what is about to be committed
//
// As a git hook, in .git/hooks/pre-commit:
//
//	#!/bin/sh
//	exec vaultly-scan -staged
//
// It exits with 0 when nothing serious was found, 1 for a high-severity finding (see -fail-on), and 2
// when a file could not be scanned.
package main

import (
	"bytes"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"os/exec"
	"strings"

	"vaultly/internal/scanner"
)

const (
	exitClean = iota
	exitFound
	exitError
)

const maxFile = 5 << 20

func main() { os.Exit(run(os.Args[1:], os.Stdin, os.Stdout, os.Stderr)) }

func run(args []string, stdin io.Reader, stdout, stderr io.Writer) int {
	fs := flag.NewFlagSet("vaultly-scan", flag.ContinueOnError)
	fs.SetOutput(stderr)
	failOn := fs.String("fail-on", string(scanner.High), "lowest severity that gives exit code 1: high, medium or low")
	staged := fs.Bool("staged", false, "scan the staged version of every file that git is about to commit")
	fs.Usage = func() {
		fmt.Fprintf(stderr, "usage: vaultly-scan [-fail-on high|medium|low] FILE...\n       vaultly-scan [-fail-on high|medium|low] -staged\n\nA line with the comment %q is skipped.\n\n", scanner.IgnoreComment)
		fs.PrintDefaults()
	}
	if err := fs.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return exitClean
		}
		return exitError
	}
	limit := scanner.Severity(*failOn).Rank()
	if limit == 0 || *staged == (fs.NArg() > 0) {
		fs.Usage()
		return exitError
	}

	files, read := fs.Args(), func(name string) ([]byte, error) { return readFile(name, stdin) }
	if *staged {
		var err error
		if files, err = stagedFiles(); err != nil {
			fmt.Fprintf(stderr, "vaultly-scan: %v\n", err)
			return exitError
		}
		read = func(name string) ([]byte, error) { return git("show", ":"+name) }
	}

	code := exitClean
	var total scanner.Counts
	ignored, scanned := 0, 0
	for _, name := range files {
		content, err := read(name)
		switch {
		case err != nil:
		case len(content) > maxFile:
			err = fmt.Errorf("larger than %d MB, not scanned", maxFile>>20)
		case bytes.IndexByte(content[:min(len(content), 8000)], 0) >= 0:
			fmt.Fprintf(stderr, "%s: binary, skipped\n", printable(name))
			continue
		}
		if err != nil {
			fmt.Fprintf(stderr, "%s: %v\n", printable(name), err)
			code = exitError
			continue
		}
		scanned++
		out := scanner.Scan(string(content))
		for _, f := range out.Findings {
			fmt.Fprintf(stdout, "%s:%d  %-6s  %s  %s\n    %s\n", printable(name), f.Line, f.Severity, f.Type, printable(f.Preview), f.Fix)
			if f.Severity.Rank() >= limit && code == exitClean {
				code = exitFound
			}
		}
		if out.Truncated {
			fmt.Fprintf(stdout, "%s: more findings not shown\n", printable(name))
			if code == exitClean { // what is not shown might be serious
				code = exitFound
			}
		}
		total.High += out.Counts.High
		total.Medium += out.Counts.Medium
		total.Low += out.Counts.Low
		ignored += out.Ignored
	}
	fmt.Fprintf(stdout, "%d files scanned: %d high, %d medium, %d low", scanned, total.High, total.Medium, total.Low)
	if ignored > 0 {
		fmt.Fprintf(stdout, " (%d lines ignored by comment)", ignored)
	}
	fmt.Fprintln(stdout)
	return code
}

func readFile(name string, stdin io.Reader) ([]byte, error) {
	if name == "-" {
		return io.ReadAll(io.LimitReader(stdin, maxFile+1))
	}
	f, err := os.Open(name)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	return io.ReadAll(io.LimitReader(f, maxFile+1))
}

// stagedFiles lists added, changed and renamed files. Names are relative to the repository's root,
// which is also how "git show :name" reads them.
func stagedFiles() ([]string, error) {
	out, err := git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "--no-ext-diff", "-z")
	if err != nil {
		return nil, err
	}
	return strings.FieldsFunc(string(out), func(r rune) bool { return r == 0 }), nil
}

func git(args ...string) ([]byte, error) {
	out, err := exec.Command("git", args...).Output()
	if err != nil {
		return nil, fmt.Errorf("git %s failed", args[0])
	}
	return out, nil
}

// printable keeps control characters in a file name or a preview away from the terminal.
func printable(s string) string {
	return strings.Map(func(r rune) rune {
		if r < ' ' || r == 0x7f || r >= 0x80 && r < 0xa0 {
			return '?'
		}
		return r
	}, s)
}
