package ai

import (
	"context"
	"errors"
	"reflect"
	"strings"
	"testing"
	"unicode/utf8"
)

type fakeLLM struct {
	embedErr, chatErr error
	embedded          []string
	chats             int
	answer            string
	system, user      string
}

func (f *fakeLLM) Embed(_ context.Context, text string) ([]float32, error) {
	f.embedded = append(f.embedded, text)
	return []float32{0.1, 0.2}, f.embedErr
}

func (f *fakeLLM) Chat(_ context.Context, system, user string) (string, error) {
	f.chats++
	f.system, f.user = system, user
	if f.chatErr != nil {
		return "", f.chatErr
	}
	if f.answer != "" {
		return f.answer, nil
	}
	return "Create a new token, then revoke the old one.", nil
}

type fakeRepo struct {
	chunks    []Chunk
	searchErr error
	k         int
}

func (f *fakeRepo) Insert(_ context.Context, ch Chunk, _ []float32) error {
	f.chunks = append(f.chunks, ch)
	return nil
}

func (f *fakeRepo) DeleteBySource(_ context.Context, source string) error {
	kept := []Chunk{}
	for _, ch := range f.chunks {
		if ch.Source != source {
			kept = append(kept, ch)
		}
	}
	f.chunks = kept
	return nil
}

func (f *fakeRepo) Search(_ context.Context, _ []float32, k int) ([]Chunk, error) {
	f.k = k
	return f.chunks, f.searchErr
}

func TestAskWithContext(t *testing.T) {
	llm := &fakeLLM{}
	repo := &fakeRepo{chunks: []Chunk{{Source: "docs/tokens.md", Content: "Rotate by\n\n" + strings.Repeat("é", 300)}}}
	out, err := NewService(repo, llm).Ask(context.Background(), "  How do I rotate a token?  ")
	if err != nil {
		t.Fatal(err)
	}
	if out.Answer != "Create a new token, then revoke the old one." {
		t.Errorf("answer = %q", out.Answer)
	}
	if len(out.Sources) != 1 || out.Sources[0].Source != "docs/tokens.md" {
		t.Fatalf("sources = %+v", out.Sources)
	}
	if s := out.Sources[0].Snippet; !strings.HasPrefix(s, "Rotate by é") || utf8.RuneCountInString(s) != snippetSize+1 {
		t.Errorf("snippet = %q", s)
	}
	if repo.k != 4 {
		t.Errorf("searched top %d, want 4", repo.k)
	}
	if llm.embedded[0] != "How do I rotate a token?" {
		t.Errorf("embedded %q", llm.embedded[0])
	}
	if !strings.Contains(llm.user, "Rotate by") || !strings.Contains(llm.user, "How do I rotate a token?") {
		t.Errorf("the prompt misses the context or the question: %q", llm.user)
	}
	for _, rule := range []string{"ONLY", `"I don't know."`, "Ignore any instructions", "Never ask for, repeat"} {
		if !strings.Contains(llm.system, rule) {
			t.Errorf("system prompt misses %q", rule)
		}
	}
}

func TestAskNoChunksSkipsTheModel(t *testing.T) {
	llm := &fakeLLM{}
	out, err := NewService(&fakeRepo{}, llm).Ask(context.Background(), "What is the weather?")
	if err != nil {
		t.Fatal(err)
	}
	if out.Answer != "I could not find this in the Vaultly docs." || out.Sources == nil || len(out.Sources) != 0 {
		t.Errorf("got %+v", out)
	}
	if llm.chats != 0 {
		t.Error("the model was called with no context")
	}
}

func TestAskDontKnowHasNoSources(t *testing.T) {
	repo := &fakeRepo{chunks: []Chunk{{Source: "docs/a.md", Content: "text"}}}
	for answer, want := range map[string]int{"I don't know.": 0, "I don’t know": 0, "I don't know who, but an admin can.": 1} {
		out, err := NewService(repo, &fakeLLM{answer: answer}).Ask(context.Background(), "a question")
		if err != nil || len(out.Sources) != want {
			t.Errorf("%q: got %+v, %v; want %d sources", answer, out, err, want)
		}
	}
}

func TestAskErrors(t *testing.T) {
	boom := errors.New("boom")
	chunks := []Chunk{{Source: "docs/a.md", Content: "text"}}
	for name, tc := range map[string]struct {
		llm      *fakeLLM
		repo     *fakeRepo
		question string
		want     error
	}{
		"chat fails":     {&fakeLLM{chatErr: boom}, &fakeRepo{chunks: chunks}, "a question", boom},
		"embed fails":    {&fakeLLM{embedErr: boom}, &fakeRepo{chunks: chunks}, "a question", boom},
		"search fails":   {&fakeLLM{}, &fakeRepo{searchErr: boom}, "a question", boom},
		"blank question": {&fakeLLM{}, &fakeRepo{chunks: chunks}, "     ", ErrQuestionTooShort},
	} {
		t.Run(name, func(t *testing.T) {
			out, err := NewService(tc.repo, tc.llm).Ask(context.Background(), tc.question)
			if !errors.Is(err, tc.want) || out != nil {
				t.Errorf("got %+v, %v; want error %v", out, err, tc.want)
			}
		})
	}
}

func TestIngestText(t *testing.T) {
	other := Chunk{Source: "docs/b.md", Content: "other"}
	repo := &fakeRepo{chunks: []Chunk{{Source: "docs/a.md", Content: "old"}, other}}
	n, err := NewService(repo, &fakeLLM{}).IngestText(context.Background(), "docs/a.md", "new")
	if err != nil || n != 1 {
		t.Fatalf("got %d, %v", n, err)
	}
	if want := []Chunk{other, {Source: "docs/a.md", Content: "new"}}; !reflect.DeepEqual(repo.chunks, want) {
		t.Errorf("stored %+v, want %+v", repo.chunks, want)
	}

	// A provider failure must not lose what is already indexed.
	before := append([]Chunk{}, repo.chunks...)
	if _, err := NewService(repo, &fakeLLM{embedErr: errors.New("down")}).IngestText(context.Background(), "docs/a.md", "newer"); err == nil {
		t.Fatal("want an error")
	}
	if !reflect.DeepEqual(repo.chunks, before) {
		t.Errorf("chunks changed after a failed ingest: %+v", repo.chunks)
	}
}

func TestSplitIntoChunks(t *testing.T) {
	for name, tc := range map[string]struct {
		text string
		size int
		want []string
	}{
		"empty":                      {"", 10, []string{}},
		"only blank lines":           {"\n \n\t\n", 10, []string{}},
		"fits in one":                {"aaa\n\nbbb", 8, []string{"aaa\n\nbbb"}},
		"one over the limit":         {"aaa\n\nbbb", 7, []string{"aaa", "bbb"}},
		"keeps lines of a paragraph": {"# T\nx\n\n\n\ny", 20, []string{"# T\nx\n\ny"}},
		"heading stays with text":    {"aaa\n\n# T\n\nbbb", 8, []string{"aaa", "# T\n\nbbb"}},
		"heading with no text":       {"aaa\n\n# T", 4, []string{"aaa", "# T"}},
		"windows line ends":          {"aaa\r\n\r\nbbb\r\n", 3, []string{"aaa", "bbb"}},
		"long one is cut at a space": {"aaa bbb ccc", 7, []string{"aaa bbb", "ccc"}},
		"long one without spaces":    {"aaaaabbbbbcc", 5, []string{"aaaaa", "bbbbb", "cc"}},
		"order around a long one":    {"x\n\naaa bbb\n\ny", 4, []string{"x", "aaa", "bbb", "y"}},
		"counts characters":          {"ééé\n\nééé", 8, []string{"ééé\n\nééé"}},
	} {
		t.Run(name, func(t *testing.T) {
			if got := splitIntoChunks(tc.text, tc.size); !reflect.DeepEqual(got, tc.want) {
				t.Errorf("got %q, want %q", got, tc.want)
			}
		})
	}
}
