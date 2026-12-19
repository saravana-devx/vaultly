-- Agent tokens: one AI agent, one secret, one use, a few minutes. Idempotent: the runner executes every
-- file on each start. Only the SHA-256 hash of a token is stored; the raw value is returned once.
CREATE TABLE IF NOT EXISTS agent_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash  bytea NOT NULL UNIQUE,
  agent_name  text NOT NULL,
  secret_id   uuid NOT NULL REFERENCES secrets(id) ON DELETE CASCADE,
  environment text NOT NULL,                                        -- slug, checked again on use
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz,
  created_by  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- the human who approved it
  revoked_at  timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS agent_tokens_expires_idx ON agent_tokens (expires_at);
