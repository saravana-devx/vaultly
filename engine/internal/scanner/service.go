// Package scanner looks for secrets that were left in a file. It reports where they are and what kind
// they are, never the values: content and matches must not be stored, logged, put in an error or sent on.
package scanner

import (
	"context"
	"fmt"
	"log"
	"slices"
	"strings"
	"time"
	"unicode/utf8"
)

const (
	// MaxContent is the most the API accepts, in bytes.
	MaxContent = 200 << 10

	// IgnoreComment anywhere on a line keeps the scanner from reporting that line.
	IgnoreComment = "vaultly-scan:ignore"

	maxFindings    = 500
	summaryTimeout = 10 * time.Second
)

// LLM is the one method of ai.LLMClient used here.
type LLM interface {
	Chat(ctx context.Context, system, user string) (string, error)
}

type Service struct{ llm LLM }

// NewService takes a nil llm to leave out the AI summary.
func NewService(llm LLM) *Service { return &Service{llm: llm} }

func (s *Service) Scan(ctx context.Context, content string) (*Result, error) {
	if len(content) > MaxContent {
		return nil, ErrTooLarge
	}
	out := Scan(content)
	if s.llm != nil && len(out.Findings) > 0 {
		out.RiskSummary = s.summarize(ctx, out.Findings)
	}
	return out, nil
}

// Scan checks text of any size. The command-line tool uses it directly.
func Scan(content string) *Result {
	out := &Result{Findings: []Finding{}}
	n := 0
	for line := range strings.Lines(content) {
		n++
		found := scanLine(line, n)
		if len(found) > 0 && strings.Contains(line, IgnoreComment) {
			out.Ignored++
			continue
		}
		for _, f := range found {
			switch f.Severity {
			case High:
				out.Counts.High++
			case Medium:
				out.Counts.Medium++
			default:
				out.Counts.Low++
			}
			if len(out.Findings) == maxFindings {
				out.Truncated = true
				continue
			}
			out.Findings = append(out.Findings, f)
		}
	}
	return out
}

func scanLine(line string, n int) []Finding {
	var found []Finding
	var taken [][2]int // the parts of the line already reported
	for _, r := range rules {
		for _, m := range r.re.FindAllStringSubmatchIndex(line, -1) {
			groups := make([]string, len(m)/2)
			for i := range groups {
				if m[2*i] >= 0 {
					groups[i] = line[m[2*i]:m[2*i+1]]
				}
			}
			severity := r.severity
			if r.judge != nil {
				var ok bool
				if severity, ok = r.judge(groups); !ok {
					continue
				}
			}
			start, end := valueSpan(r.id, m)
			if slices.ContainsFunc(taken, func(t [2]int) bool { return start < t[1] && t[0] < end }) {
				continue
			}
			taken = append(taken, [2]int{start, end})
			fix := r.fix
			if r.id == "sensitive_assignment" && severity == Low {
				fix = fixWeak
			}
			found = append(found, Finding{Line: n, Rule: r.id, Type: r.name, Severity: severity, Preview: mask(line[start:end]), Fix: fix})
		}
	}
	return found
}

// valueSpan is where the secret itself sits in a match: the last group of an assignment (one of its
// three ways to quote), group 1 of the other rules, or the whole match when there are no groups.
func valueSpan(rule string, m []int) (start, end int) {
	first := 1
	if rule == "sensitive_assignment" {
		first = 2
	}
	for i := first; 2*i+1 < len(m); i++ {
		if m[2*i] >= 0 {
			return m[2*i], m[2*i+1]
		}
	}
	return m[0], m[1]
}

// mask shows the first 4 characters and 8 asterisks, whatever the length, so the preview doesn't give
// that away. Values under 12 characters show only a third, because 4 would be too much of them.
func mask(value string) string {
	show := min(4, utf8.RuneCountInString(value)/3)
	return string([]rune(value)[:show]) + "********"
}

const summaryPrompt = `You explain the result of a secret scan to a developer. You get only the kinds of secrets found, with counts and severities. Write two or three short plain sentences: what someone could do with these, and what to fix first. Do not invent details, do not ask for the secrets, and use no Markdown.`

// summarize tells the model rule names, severities and counts: text from this package, never from the
// scanned content. A failure only costs the summary.
func (s *Service) summarize(ctx context.Context, found []Finding) string {
	ctx, cancel := context.WithTimeout(ctx, summaryTimeout)
	defer cancel()
	text, err := s.llm.Chat(ctx, summaryPrompt, describe(found))
	if err != nil {
		log.Printf("scanner: summary: %v", err)
		return ""
	}
	return text
}

func describe(found []Finding) string {
	var b strings.Builder
	for _, r := range rules {
		for _, sev := range []Severity{High, Medium, Low} {
			n := 0
			for _, f := range found {
				if f.Rule == r.id && f.Severity == sev {
					n++
				}
			}
			if n > 0 {
				fmt.Fprintf(&b, "%s: %d (%s)\n", r.name, n, sev)
			}
		}
	}
	return b.String()
}
