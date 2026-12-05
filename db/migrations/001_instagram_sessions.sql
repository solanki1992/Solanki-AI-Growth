-- Run this migration against the Postgres database connected to Vercel.
-- Tokens are encrypted by the application before they are stored here.
CREATE TABLE IF NOT EXISTS instagram_sessions (
  session_hash TEXT PRIMARY KEY,
  encrypted_payload TEXT NOT NULL,
  token_expires_at TIMESTAMPTZ NULL,
  session_expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS instagram_sessions_expiry_idx
  ON instagram_sessions (session_expires_at);
