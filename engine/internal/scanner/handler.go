package scanner

import (
	"errors"
	"io"
	"net/http"

	"github.com/gin-gonic/gin"

	"vaultly/internal/httpx"
)

// maxBody leaves room for JSON escaping, which can make the content up to six times longer.
const maxBody = 6*MaxContent + 4<<10

// maxDrain is how much of an oversized body is read and thrown away. Hanging up in the middle of an
// upload would show the client a broken connection instead of the 413.
const maxDrain = 8 << 20

type Handler struct{ svc *Service }

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

func (h *Handler) Scan(c *gin.Context) {
	whole := c.Request.Body
	c.Request.Body = http.MaxBytesReader(c.Writer, whole, maxBody)
	var body ScanRequest
	if err := c.ShouldBindJSON(&body); err != nil {
		if _, ok := errors.AsType[*http.MaxBytesError](err); ok {
			_, _ = io.CopyN(io.Discard, whole, maxDrain)
			httpx.Fail(c, ErrTooLarge)
			return
		}
		httpx.BindError(c, err)
		return
	}
	ctx, cancel := httpx.Timeout(c, httpx.DefaultTimeout+summaryTimeout)
	defer cancel()
	out, err := h.svc.Scan(ctx, body.Content)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.Success(c, http.StatusOK, MsgScanned, out)
}
