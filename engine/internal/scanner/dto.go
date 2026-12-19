package scanner

type ScanRequest struct {
	Filename string `json:"filename" binding:"required,max=255"`
	Content  string `json:"content" binding:"required"`
}

// Finding describes a possible leak without repeating it.
type Finding struct {
	Line     int      `json:"line"`
	Rule     string   `json:"rule"`
	Type     string   `json:"type"`
	Severity Severity `json:"severity"`
	// Preview is the masked start of the match (see mask), never the whole value.
	Preview string `json:"preview"`
	Fix     string `json:"fix"`
}

type Counts struct {
	High   int `json:"high"`
	Medium int `json:"medium"`
	Low    int `json:"low"`
}

// Result is everything a scan returns. It must never hold the content or a full match.
type Result struct {
	Findings []Finding `json:"findings"`
	Counts   Counts    `json:"counts"`
	// Ignored counts the lines skipped because of an ignore comment, so that none is skipped silently.
	Ignored int `json:"ignored"`
	// Truncated is set when there were more than maxFindings. Counts still covers all of them.
	Truncated bool `json:"truncated"`
	// RiskSummary is written by an AI model from rule names and counts alone. Empty unless turned on.
	RiskSummary string `json:"risk_summary,omitempty"`
}
