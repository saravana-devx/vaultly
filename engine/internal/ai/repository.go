package ai

import (
	"context"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct{ db *pgxpool.Pool }

func NewRepository(db *pgxpool.Pool) *Repository { return &Repository{db: db} }

// CheckReady reports ErrNotMigrated when migration 008 was skipped because pgvector is missing.
func (r *Repository) CheckReady(ctx context.Context) error {
	var ok bool
	if err := r.db.QueryRow(ctx, `SELECT to_regclass('doc_chunks') IS NOT NULL`).Scan(&ok); err != nil {
		return err
	}
	if !ok {
		return ErrNotMigrated
	}
	return nil
}

func (r *Repository) Insert(ctx context.Context, ch Chunk, embedding []float32) error {
	_, err := r.db.Exec(ctx, `INSERT INTO doc_chunks (source,content,embedding) VALUES ($1,$2,$3::vector)`,
		ch.Source, ch.Content, vectorLiteral(embedding))
	return err
}

func (r *Repository) DeleteBySource(ctx context.Context, source string) error {
	_, err := r.db.Exec(ctx, `DELETE FROM doc_chunks WHERE source=$1`, source)
	return err
}

// Search returns the k chunks closest in meaning to the embedding, nearest first.
func (r *Repository) Search(ctx context.Context, embedding []float32, k int) ([]Chunk, error) {
	rows, err := r.db.Query(ctx, `SELECT source, content FROM doc_chunks ORDER BY embedding <=> $1::vector LIMIT $2`,
		vectorLiteral(embedding), k)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Chunk{}
	for rows.Next() {
		var ch Chunk
		if err := rows.Scan(&ch.Source, &ch.Content); err != nil {
			return nil, err
		}
		out = append(out, ch)
	}
	return out, rows.Err()
}

// vectorLiteral writes pgvector's text form, "[0.1,0.2]".
func vectorLiteral(v []float32) string {
	var b strings.Builder
	b.WriteByte('[')
	for i, f := range v {
		if i > 0 {
			b.WriteByte(',')
		}
		b.WriteString(strconv.FormatFloat(float64(f), 'g', -1, 32))
	}
	b.WriteByte(']')
	return b.String()
}
