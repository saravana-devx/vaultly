package ai

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"vaultly/internal/config"
)

func testClient(t *testing.T, h http.HandlerFunc) *HTTPClient {
	t.Helper()
	srv := httptest.NewServer(h)
	t.Cleanup(srv.Close)
	c := NewHTTPClient(config.AI{GeminiAPIKey: "gem-key", GeminiEmbedModel: "embed-model", GroqAPIKey: "groq-key", GroqChatModel: "org/chat-model"})
	c.geminiURL, c.groqURL = srv.URL, srv.URL
	return c
}

func TestEmbedRequest(t *testing.T) {
	c := testClient(t, func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			Content struct {
				Parts []struct{ Text string }
			}
			OutputDimensionality int
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		if r.URL.Path != "/models/embed-model:embedContent" || r.Header.Get("x-goog-api-key") != "gem-key" ||
			body.OutputDimensionality != 768 || len(body.Content.Parts) != 1 || body.Content.Parts[0].Text != "hello" {
			t.Errorf("bad request: %s %+v", r.URL.Path, body)
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"embedding": map[string]any{"values": make([]float32, 768)}})
	})
	if v, err := c.Embed(context.Background(), "hello"); err != nil || len(v) != 768 {
		t.Errorf("got %d values, %v", len(v), err)
	}
}

func TestEmbedRejectsWrongDimensions(t *testing.T) {
	c := testClient(t, func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(`{"embedding":{"values":[0.1,0.2]}}`))
	})
	if _, err := c.Embed(context.Background(), "hello"); err == nil {
		t.Error("want an error")
	}
}

func TestChatRequest(t *testing.T) {
	c := testClient(t, func(w http.ResponseWriter, r *http.Request) {
		var body map[string]any
		_ = json.NewDecoder(r.Body).Decode(&body)
		if r.URL.Path != "/chat/completions" || r.Header.Get("Authorization") != "Bearer groq-key" ||
			body["model"] != "org/chat-model" || body["temperature"] != 0.2 {
			t.Errorf("bad request: %s %+v", r.URL.Path, body)
		}
		if _, ok := body["tools"]; ok {
			t.Error("the model must never be given tools")
		}
		_, _ = w.Write([]byte(`{"choices":[{"message":{"content":" hi "}}]}`))
	})
	if got, err := c.Chat(context.Background(), "sys", "usr"); err != nil || got != "hi" {
		t.Errorf("got %q, %v", got, err)
	}
}

// These errors are logged, so they must not carry keys or anything the provider quotes back.
func TestErrorsHoldNoKeysOrPrompt(t *testing.T) {
	c := testClient(t, func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusUnauthorized)
		_, _ = w.Write([]byte(`{"error":{"message":"bad key groq-key for: my question","code":"invalid_api_key"}}`))
	})
	_, err := c.Chat(context.Background(), "sys", "my question")
	if err == nil {
		t.Fatal("want an error")
	}
	if s := err.Error(); s != "groq chat: status 401 invalid_api_key" || strings.Contains(s, "question") {
		t.Errorf("error = %q", s)
	}
}

func TestProviderRateLimitIsBusy(t *testing.T) {
	c := testClient(t, func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusTooManyRequests)
		_, _ = w.Write([]byte(`{"error":{"message":"slow down","code":"rate_limit_exceeded"}}`))
	})
	if _, err := c.Chat(context.Background(), "sys", "usr"); !errors.Is(err, ErrBusy) {
		t.Errorf("got %v, want ErrBusy", err)
	}
}

func TestVectorLiteral(t *testing.T) {
	if got := vectorLiteral([]float32{0.1, -2, 1e-7}); got != "[0.1,-2,1e-07]" {
		t.Errorf("got %s", got)
	}
}
