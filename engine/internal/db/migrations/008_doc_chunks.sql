-- Documentation chunks for the docs assistant (internal/ai). Holds text from docs/*.md only, never secrets.
-- Idempotent: the runner executes every file on each start.
-- The assistant is optional and the stock postgres image has no pgvector, so this is skipped where the
-- extension is not installed. With AI_ENABLED=true the server then refuses to start and says why.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
    RAISE NOTICE 'pgvector is not installed: doc_chunks not created';
    RETURN;
  END IF;

  CREATE EXTENSION IF NOT EXISTS vector;

  CREATE TABLE IF NOT EXISTS doc_chunks (
    id         bigserial PRIMARY KEY,
    source     text NOT NULL,                      -- file the text came from, e.g. docs/environments.md
    content    text NOT NULL,
    embedding  vector(768) NOT NULL,               -- must match embeddingDims in internal/ai/llm.go
    created_at timestamptz NOT NULL DEFAULT now()
  );

  CREATE INDEX IF NOT EXISTS doc_chunks_source_idx ON doc_chunks (source);
  CREATE INDEX IF NOT EXISTS doc_chunks_embedding_idx ON doc_chunks USING hnsw (embedding vector_cosine_ops);
END $$;
