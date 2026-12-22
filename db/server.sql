BEGIN;
CREATE SCHEMA IF NOT EXISTS neurallab;
REVOKE ALL ON SCHEMA neurallab FROM PUBLIC;
CREATE TABLE IF NOT EXISTS neurallab.accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 login text NOT NULL CHECK (char_length(login) BETWEEN 3 AND 32),
 login_key text NOT NULL UNIQUE,
 password_hash text NOT NULL CHECK (length(password_hash)=60 AND left(password_hash,4) IN ('$2a$','$2b$','$2y$')),
 is_admin boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (is_admin = (login_key='admin'))
);
CREATE TABLE IF NOT EXISTS neurallab.sessions (
 token_hash text PRIMARY KEY CHECK(token_hash ~ '^[0-9a-f]{64}$'),
 account_id uuid NOT NULL REFERENCES neurallab.accounts ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_by_account ON neurallab.sessions(account_id);
CREATE INDEX IF NOT EXISTS sessions_by_expiry ON neurallab.sessions(expires_at);
CREATE TABLE IF NOT EXISTS neurallab.limits (
 bucket text PRIMARY KEY, attempts integer NOT NULL, resets_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS neurallab.migrations (
 version text PRIMARY KEY, finished_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE VIEW neurallab.account_activity AS
SELECT a.id,a.login,a.is_admin,a.created_at,
 count(s.token_hash) FILTER (WHERE s.expires_at>now())::int AS active_sessions
FROM neurallab.accounts a LEFT JOIN neurallab.sessions s ON a.id=s.account_id GROUP BY a.id;
COMMIT;
