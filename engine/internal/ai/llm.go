package ai

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"vaultly/internal/config"
)

const (
	geminiBaseURL = "https://generativelanguage.googleapis.com/v1beta"
	groqBaseURL   = "https://api.groq.com/openai/v1"

	embeddingDims   = 768 // must match doc_chunks.embedding in migration 008
	chatTemperature = 0.2
	llmTimeout      = 30 * time.Second
	maxLLMResponse  = 4 << 20
)

// LLMClient turns text into vectors and answers a prompt. It is given no tools, so a model can
// only return text: it has no way to call Vaultly or read a secret.
type LLMClient interface {
	Embed(ctx context.Context, text string) ([]float32, error)
	Chat(ctx context.Context, system, user string) (string, error)
}

// HTTPClient embeds with Gemini and chats with Groq. Its errors carry only a status and an error
// code: never a key, the prompt, or the provider's message, which can quote the prompt.
type HTTPClient struct {
	cfg       config.AI
	http      *http.Client
	geminiURL string
	groqURL   string
}

func NewHTTPClient(cfg config.AI) *HTTPClient {
	return &HTTPClient{cfg: cfg, http: &http.Client{Timeout: llmTimeout}, geminiURL: geminiBaseURL, groqURL: groqBaseURL}
}

func (c *HTTPClient) Embed(ctx context.Context, text string) ([]float32, error) {
	body := map[string]any{
		"content":              map[string]any{"parts": []map[string]string{{"text": text}}},
		"outputDimensionality": embeddingDims,
	}
	var out struct {
		Embedding struct {
			Values []float32 `json:"values"`
		} `json:"embedding"`
	}
	endpoint := c.geminiURL + "/models/" + url.PathEscape(c.cfg.GeminiEmbedModel) + ":embedContent"
	if err := c.post(ctx, endpoint, "x-goog-api-key", c.cfg.GeminiAPIKey, body, &out); err != nil {
		return nil, fmt.Errorf("gemini embed: %w", err)
	}
	if n := len(out.Embedding.Values); n != embeddingDims {
		return nil, fmt.Errorf("gemini embed: got %d dimensions, want %d", n, embeddingDims)
	}
	return out.Embedding.Values, nil
}

func (c *HTTPClient) Chat(ctx context.Context, system, user string) (string, error) {
	body := map[string]any{
		"model":       c.cfg.GroqChatModel,
		"temperature": chatTemperature,
		"messages": []map[string]string{
			{"role": "system", "content": system},
			{"role": "user", "content": user},
		},
	}
	var out struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := c.post(ctx, c.groqURL+"/chat/completions", "Authorization", "Bearer "+c.cfg.GroqAPIKey, body, &out); err != nil {
		return "", fmt.Errorf("groq chat: %w", err)
	}
	if len(out.Choices) == 0 || strings.TrimSpace(out.Choices[0].Message.Content) == "" {
		return "", errors.New("groq chat: empty answer")
	}
	return strings.TrimSpace(out.Choices[0].Message.Content), nil
}

func (c *HTTPClient) post(ctx context.Context, endpoint, authHeader, authValue string, body, out any) error {
	payload, err := json.Marshal(body)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(payload))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set(authHeader, authValue)
	res, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(res.Body, maxLLMResponse))
	if err != nil {
		return err
	}
	if res.StatusCode == http.StatusTooManyRequests {
		return fmt.Errorf("status 429 %s: %w", errorCode(raw), ErrBusy)
	}
	if res.StatusCode != http.StatusOK {
		return fmt.Errorf("status %d %s", res.StatusCode, errorCode(raw))
	}
	if err := json.Unmarshal(raw, out); err != nil {
		return errors.New("unreadable response")
	}
	return nil
}

// errorCode picks the short machine-readable code out of a provider error: Gemini sends
// error.status ("INVALID_ARGUMENT"), Groq error.code ("invalid_api_key").
func errorCode(raw []byte) string {
	var e struct {
		Error struct {
			Status string `json:"status"`
			Code   any    `json:"code"`
		} `json:"error"`
	}
	if json.Unmarshal(raw, &e) != nil {
		return ""
	}
	if e.Error.Status != "" {
		return e.Error.Status
	}
	code, _ := e.Error.Code.(string)
	return code
}
