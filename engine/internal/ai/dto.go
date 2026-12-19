package ai

type AskRequest struct {
	Question string `json:"question" binding:"required,min=3,max=500"`
}

type StatusResponse struct {
	Enabled bool `json:"enabled"`
}

type SourceRef struct {
	Source  string `json:"source"`
	Snippet string `json:"snippet"`
}

type AskResponse struct {
	Answer  string      `json:"answer"`
	Sources []SourceRef `json:"sources"`
}
