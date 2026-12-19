package agenttoken

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"vaultly/internal/dberr"
	"vaultly/internal/pii"
)

const (
	fSlug = "environments.slug"
	fPath = "secrets.path"
	fKey  = "secrets.key"

	fDynamic = "dynamic_configs.name"
)

type Repository struct {
	db  *pgxpool.Pool
	box *pii.Box
}

func NewRepository(db *pgxpool.Pool, box *pii.Box) *Repository { return &Repository{db: db, box: box} }

func (r *Repository) open(t *Target) {
	keyField := fKey
	if t.Temporary {
		keyField = fDynamic
	}
	t.Env, t.Path, t.Key = r.box.OpenName(fSlug, t.Env), r.box.OpenName(fPath, t.Path), r.box.OpenName(keyField, t.Key)
}

const (
	selectSecret = `SELECT s.project_id, p.org_id, e.slug, s.path, s.key
		FROM secrets s JOIN projects p ON p.id=s.project_id JOIN environments e ON e.id=s.env_id WHERE s.id=$1`
	selectDynamic = `SELECT d.project_id, p.org_id, e.slug, '', d.name
		FROM dynamic_configs d JOIN projects p ON p.id=d.project_id JOIN environments e ON e.id=d.env_id WHERE d.id=$1`
)

func (r *Repository) Target(ctx context.Context, id uuid.UUID, temporary bool) (*Target, error) {
	t := &Target{ID: id, Temporary: temporary}
	query := selectSecret
	if temporary {
		query = selectDynamic
	}
	err := r.db.QueryRow(ctx, query, id).Scan(&t.ProjectID, &t.OrgID, &t.Env, &t.Path, &t.Key)
	if dberr.IsNoRows(err) {
		return nil, ErrSecretNotFound
	}
	if err != nil {
		return nil, err
	}
	r.open(t)
	return t, nil
}

func (r *Repository) Create(ctx context.Context, n New) (uuid.UUID, error) {
	var secretID, dynamicID *uuid.UUID
	if n.Target.Temporary {
		dynamicID = &n.Target.ID
	} else {
		secretID = &n.Target.ID
	}
	var id uuid.UUID
	err := r.db.QueryRow(ctx, `INSERT INTO agent_tokens (token_hash,agent_name,secret_id,dynamic_id,environment,expires_at,created_by)
		VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`, n.Hash, n.AgentName, secretID, dynamicID, n.Target.Env, n.ExpiresAt, n.CreatedBy).Scan(&id)
	return id, err
}

const selectRecord = `SELECT t.id, t.token_hash, t.agent_name, t.environment, t.expires_at, t.used_at, t.revoked_at, t.lease_id,
		coalesce(s.id, d.id), d.id IS NOT NULL, p.id, p.org_id, e.slug, coalesce(s.path, ''), coalesce(s.key, d.name), s.expires_at, s.encrypted_value
	FROM agent_tokens t
	LEFT JOIN secrets s ON s.id=t.secret_id
	LEFT JOIN dynamic_configs d ON d.id=t.dynamic_id
	JOIN projects p ON p.id=coalesce(s.project_id, d.project_id)
	JOIN environments e ON e.id=coalesce(s.env_id, d.env_id) `

func (r *Repository) scan(row pgx.Row) (*Record, error) {
	t := &Record{}
	if err := row.Scan(&t.TokenID, &t.Hash, &t.AgentName, &t.Environment, &t.ExpiresAt, &t.UsedAt, &t.RevokedAt, &t.LeaseID,
		&t.ID, &t.Temporary, &t.ProjectID, &t.OrgID, &t.Env, &t.Path, &t.Key, &t.SecretExpiresAt, &t.Ciphertext); err != nil {
		return nil, err
	}
	r.open(&t.Target)
	return t, nil
}

func (r *Repository) ByID(ctx context.Context, id uuid.UUID) (*Record, error) {
	t, err := r.scan(r.db.QueryRow(ctx, selectRecord+`WHERE t.id=$1`, id))
	if dberr.IsNoRows(err) {
		return nil, ErrNotFound
	}
	return t, err
}

func (r *Repository) ByHash(ctx context.Context, hash []byte) (*Record, error) {
	t, err := r.scan(r.db.QueryRow(ctx, selectRecord+`WHERE t.token_hash=$1`, hash))
	if dberr.IsNoRows(err) {
		return nil, ErrInvalidToken
	}
	return t, err
}

// Use locks the token, lets accept check it and open the secret, and marks it used, all in one
// transaction. Two requests with the same token queue on the lock, so the second sees it as used.
// If accept or the commit fails, nothing changes.
func (r *Repository) Use(ctx context.Context, id uuid.UUID, accept func(*Record) error) error {
	return pgx.BeginFunc(ctx, r.db, func(tx pgx.Tx) error {
		t, err := r.scan(tx.QueryRow(ctx, selectRecord+`WHERE t.id=$1 FOR UPDATE OF t`, id))
		if dberr.IsNoRows(err) {
			return ErrInvalidToken
		}
		if err != nil {
			return err
		}
		if err := accept(t); err != nil {
			return err
		}
		_, err = tx.Exec(ctx, `UPDATE agent_tokens SET used_at=now() WHERE id=$1`, id)
		return err
	})
}

// SetLease remembers the login made for a token. nil forgets it, once it is deleted.
func (r *Repository) SetLease(ctx context.Context, id uuid.UUID, lease *uuid.UUID) error {
	_, err := r.db.Exec(ctx, `UPDATE agent_tokens SET lease_id=$2 WHERE id=$1`, id, lease)
	return err
}

// Revoke ends a token that could still be used, and reports whether there was one.
func (r *Repository) Revoke(ctx context.Context, id uuid.UUID, now time.Time) (bool, error) {
	tag, err := r.db.Exec(ctx, `UPDATE agent_tokens SET revoked_at=$2 WHERE id=$1 AND revoked_at IS NULL AND used_at IS NULL AND expires_at > $2`, id, now)
	return tag.RowsAffected() == 1, err
}

func (r *Repository) DeleteExpiredBefore(ctx context.Context, t time.Time) error {
	_, err := r.db.Exec(ctx, `DELETE FROM agent_tokens WHERE expires_at < $1`, t)
	return err
}
