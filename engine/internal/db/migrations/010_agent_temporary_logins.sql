-- Agent tokens can also stand for a dynamic secret: the agent then gets a database login made for that
-- one use. Idempotent: the runner executes every file on each start.
ALTER TABLE agent_tokens ALTER COLUMN secret_id DROP NOT NULL;
ALTER TABLE agent_tokens ADD COLUMN IF NOT EXISTS dynamic_id uuid REFERENCES dynamic_configs(id) ON DELETE CASCADE;
-- the login made for this token, until it is deleted
ALTER TABLE agent_tokens ADD COLUMN IF NOT EXISTS lease_id uuid REFERENCES dynamic_leases(id) ON DELETE SET NULL;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'agent_tokens_one_target') THEN
    ALTER TABLE agent_tokens ADD CONSTRAINT agent_tokens_one_target CHECK (num_nonnulls(secret_id, dynamic_id) = 1);
  END IF;
END $$;
