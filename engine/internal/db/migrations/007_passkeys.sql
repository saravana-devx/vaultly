-- Passkeys (WebAuthn) as a second sign-in factor. Idempotent: the runner executes every file on each start.
-- A passkey's public key is not a secret, so it is stored as-is; the user-chosen name may hold personal
-- data ("Lily's iPhone") and is sealed by the application like other personal fields (internal/pii).
CREATE TABLE IF NOT EXISTS webauthn_credentials (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  credential_id      bytea NOT NULL UNIQUE,              -- the authenticator's id for this key
  public_key         bytea NOT NULL,                     -- COSE-encoded public key
  sign_count         bigint NOT NULL DEFAULT 0,          -- clone detection: must grow on every use
  transports         text[] NOT NULL DEFAULT '{}',       -- usb, nfc, ble, internal, hybrid: hints for the browser
  name_enc           text NOT NULL,                      -- sealed display name
  -- What go-webauthn needs to verify later sign-ins.
  flags              smallint NOT NULL DEFAULT 0,        -- authenticator flags byte (backup eligible/state, UV)
  aaguid             bytea,                              -- authenticator model id
  attestation_type   text NOT NULL DEFAULT '',
  attestation_format text NOT NULL DEFAULT '',
  created_at         timestamptz NOT NULL DEFAULT now(),
  last_used_at       timestamptz
);

CREATE INDEX IF NOT EXISTS webauthn_credentials_user_idx ON webauthn_credentials (user_id);
