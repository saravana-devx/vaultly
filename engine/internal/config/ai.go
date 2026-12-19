package config

import (
	"fmt"
	"os"
)

// AI configures the optional docs assistant (internal/ai). It is off unless AI_ENABLED=true.
type AI struct {
	Enabled          bool
	GeminiAPIKey     string
	GeminiEmbedModel string
	GroqAPIKey       string
	GroqChatModel    string
	// ScanSummary adds an AI-written risk summary to leak scans. It also needs Enabled.
	ScanSummary bool
}

// LoadAI reads only the assistant's settings, so cmd/ingest can run without the server's secrets.
func LoadAI() AI {
	return AI{
		Enabled:          os.Getenv("AI_ENABLED") == "true",
		GeminiAPIKey:     os.Getenv("GEMINI_API_KEY"),
		GeminiEmbedModel: os.Getenv("GEMINI_EMBED_MODEL"),
		GroqAPIKey:       os.Getenv("GROQ_API_KEY"),
		GroqChatModel:    os.Getenv("GROQ_CHAT_MODEL"),
		ScanSummary:      os.Getenv("SCANNER_AI_SUMMARY") == "true",
	}
}

// CheckEmbed verifies what is needed to embed text.
func (a AI) CheckEmbed() error {
	if a.GeminiAPIKey == "" || a.GeminiEmbedModel == "" {
		return fmt.Errorf("the docs assistant needs GEMINI_API_KEY and GEMINI_EMBED_MODEL")
	}
	return nil
}

// Check verifies what is needed to answer questions.
func (a AI) Check() error {
	if err := a.CheckEmbed(); err != nil {
		return err
	}
	if a.GroqAPIKey == "" || a.GroqChatModel == "" {
		return fmt.Errorf("AI_ENABLED=true needs GROQ_API_KEY and GROQ_CHAT_MODEL")
	}
	return nil
}
