package audit

import (
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
)

func TestSearchSQLIsParameterised(t *testing.T) {
	org, now := uuid.New(), time.Now()
	evil := "x' OR '1'='1"
	sql, args := searchSQL([]uuid.UUID{org}, Filter{Action: evil, EnvSlugs: []string{evil}, From: &now, To: &now, Limit: 7}, []byte(evil))
	if strings.Contains(sql, evil) {
		t.Errorf("a value ended up in the SQL text: %s", sql)
	}
	if len(args) != 7 || !strings.Contains(sql, "LIMIT $7") || !strings.Contains(sql, "WHERE a.org_id = ANY($1) AND ") {
		t.Errorf("got %d args: %s", len(args), sql)
	}
	if sql, args = searchSQL([]uuid.UUID{org}, Filter{Limit: 50}, nil); len(args) != 2 || !strings.Contains(sql, "a.org_id = ANY($1) ORDER BY") {
		t.Errorf("an empty filter must still be scoped: %s", sql)
	}
}
