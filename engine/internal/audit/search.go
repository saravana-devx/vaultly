package audit

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
)

// Filter narrows a search. Zero fields do not filter. Every value becomes a query parameter.
type Filter struct {
	Action     string
	EnvSlugs   []string // any of these
	ActorID    *uuid.UUID
	ActorEmail string // used when ActorID is nil
	From       *time.Time
	To         *time.Time
	Limit      int
}

// Environment is one environment name in use, such as {Production, prod}.
type Environment struct{ Name, Slug string }

// FoundEntry is an Entry with its workspace, since a search can cover several.
type FoundEntry struct {
	Entry
	OrgID uuid.UUID `json:"org_id"`
}

// MemberOrgs lists the workspaces a user belongs to, whatever their role.
func (r *Reader) MemberOrgs(ctx context.Context, userID uuid.UUID) ([]uuid.UUID, error) {
	rows, err := r.db.Query(ctx, `SELECT org_id FROM memberships WHERE user_id=$1 ORDER BY org_id`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []uuid.UUID{}
	for rows.Next() {
		var id uuid.UUID
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		out = append(out, id)
	}
	return out, rows.Err()
}

// Environments lists the environments of the given workspaces. Callers check access first.
func (r *Reader) Environments(ctx context.Context, orgs []uuid.UUID) ([]Environment, error) {
	rows, err := r.db.Query(ctx, `SELECT DISTINCT e.name, e.slug FROM environments e JOIN projects p ON p.id=e.project_id WHERE p.org_id = ANY($1)`, orgs)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Environment{}
	for rows.Next() {
		var e Environment
		if err := rows.Scan(&e.Name, &e.Slug); err != nil {
			return nil, err
		}
		e.Name, e.Slug = r.sealer.OpenName("environments.name", e.Name), r.sealer.OpenName("environments.slug", e.Slug)
		out = append(out, e)
	}
	return out, rows.Err()
}

// Search returns matching events of the given workspaces, newest first. It does not check access:
// orgs must hold only workspaces where the caller is an admin, as List requires.
func (r *Reader) Search(ctx context.Context, orgs []uuid.UUID, f Filter) ([]FoundEntry, error) {
	var emailHash []byte
	if f.ActorEmail != "" {
		emailHash = r.sealer.Index(f.ActorEmail)
	}
	sql, args := searchSQL(orgs, f, emailHash)
	rows, err := r.db.Query(ctx, sql, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []FoundEntry{}
	for rows.Next() {
		var e FoundEntry
		if err := r.scanEntry(rows, &e.Entry, &e.OrgID); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}

// searchSQL builds the query from fixed text; values only ever go into args. Actor labels are
// encrypted, so an email is matched through the users table's blind index.
func searchSQL(orgs []uuid.UUID, f Filter, emailHash []byte) (string, []any) {
	args := []any{orgs}
	sql := `SELECT ` + entryColumns + `, a.org_id` + entryTables + ` WHERE a.org_id = ANY($1)`
	and := func(condition string, v any) {
		args = append(args, v)
		sql += " AND " + fmt.Sprintf(condition, len(args))
	}
	if f.Action != "" {
		and(`a.action = $%d`, f.Action)
	}
	if len(f.EnvSlugs) > 0 {
		// secret.compare records a list ("envs"), everything else one slug ("env").
		and(`CASE WHEN left(a.metadata, 1) = '{' THEN a.metadata::jsonb->>'env' = ANY($%[1]d::text[]) OR a.metadata::jsonb->'envs' ?| $%[1]d::text[] END`, f.EnvSlugs)
	}
	if f.ActorID != nil {
		and(`a.actor_id = $%d`, f.ActorID.String())
	} else if emailHash != nil {
		and(`a.actor_id = (SELECT id::text FROM users WHERE email_hash = $%d)`, emailHash)
	}
	if f.From != nil {
		and(`a.created_at >= $%d`, *f.From)
	}
	if f.To != nil {
		and(`a.created_at < $%d`, *f.To)
	}
	args = append(args, f.Limit)
	return sql + fmt.Sprintf(` ORDER BY a.created_at DESC, a.id DESC LIMIT $%d`, len(args)), args
}
