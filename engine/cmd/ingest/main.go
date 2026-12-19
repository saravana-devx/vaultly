// Command ingest loads the documentation into the docs assistant's index. Run it with `make ingest`,
// or outside Docker from engine/ with `go run ./cmd/ingest`.
//
// It reads docs/*.md and nothing else, and is safe to run again: each file replaces its old chunks.
package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"

	"vaultly/internal/ai"
	"vaultly/internal/config"
	"vaultly/internal/db"
)

// docsDir is fixed on purpose: everything in it is sent to the embedding provider. It is relative to
// engine/, and in the containers it resolves to the /docs mount.
const docsDir = "../docs"

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := run(ctx); err != nil {
		log.Fatalf("ingest: %v", err)
	}
}

func run(ctx context.Context) error {
	cfg := config.LoadAI()
	if err := cfg.CheckEmbed(); err != nil {
		return err
	}
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		return errors.New("DATABASE_URL is required")
	}
	files, err := markdownFiles()
	if err != nil {
		return err
	}

	pool, err := db.Connect(ctx, dsn)
	if err != nil {
		return err
	}
	defer pool.Close()
	if err := db.Migrate(ctx, pool); err != nil {
		return err
	}
	repo := ai.NewRepository(pool)
	if err := repo.CheckReady(ctx); err != nil {
		return err
	}
	svc := ai.NewService(repo, ai.NewHTTPClient(cfg))

	for _, name := range files {
		text, err := os.ReadFile(filepath.Join(docsDir, name))
		if err != nil {
			return err
		}
		source := "docs/" + name
		n, err := svc.IngestText(ctx, source, string(text))
		if err != nil {
			return fmt.Errorf("%s: %w", source, err)
		}
		fmt.Printf("%s -> %d chunks\n", source, n)
	}
	return nil
}

// markdownFiles lists docs/*.md. Symlinks are skipped, so a link can't pull in a file from elsewhere.
func markdownFiles() ([]string, error) {
	entries, err := os.ReadDir(docsDir)
	if err != nil {
		return nil, fmt.Errorf("%w (run this from engine/)", err)
	}
	var out []string
	for _, e := range entries {
		if e.Type().IsRegular() && filepath.Ext(e.Name()) == ".md" {
			out = append(out, e.Name())
		}
	}
	if len(out) == 0 {
		return nil, errors.New("no docs/*.md files found")
	}
	return out, nil
}
