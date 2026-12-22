-- NeuralLab v1. One PostgreSQL cluster per visitor. All times are UTC.
CREATE TABLE IF NOT EXISTS lab_models (
  id text PRIMARY KEY, company text NOT NULL, metadata jsonb NOT NULL,
  CHECK (metadata ->> 'id' = id)
);
CREATE INDEX IF NOT EXISTS model_search ON lab_models USING gin (metadata jsonb_path_ops);
CREATE TABLE IF NOT EXISTS suites (
  id text PRIMARY KEY, weight numeric(6,3) NOT NULL CHECK (weight>0)
);
CREATE TABLE IF NOT EXISTS results (
  model_id text REFERENCES lab_models ON DELETE CASCADE,
  suite_id text REFERENCES suites ON DELETE CASCADE,
  points numeric(5,2) NOT NULL CHECK (points BETWEEN 0 AND 100),
  PRIMARY KEY(model_id,suite_id)
);
CREATE OR REPLACE VIEW leaderboard AS
WITH scores AS (
 SELECT model_id, round(sum(points * weight)/sum(weight),1) AS score
 FROM results JOIN suites ON suite_id=suites.id GROUP BY model_id
)
SELECT metadata || jsonb_build_object('score',score,'rank',rank() OVER (ORDER BY score DESC)) AS model
FROM scores JOIN lab_models ON lab_models.id=model_id ORDER BY score DESC,model_id;
CREATE TABLE IF NOT EXISTS completions (id text PRIMARY KEY, completed_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS bookmarks (id text PRIMARY KEY REFERENCES lab_models ON DELETE CASCADE, saved_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS runs (
 id uuid PRIMARY KEY, lab text NOT NULL CHECK(lab IN ('train','vision','language','generate')),
 title text NOT NULL CHECK(length(title) BETWEEN 1 AND 160),
 payload jsonb NOT NULL CHECK(payload ->> 'lab' = lab),
 saved_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS experiment_by_date ON runs (lab,saved_at DESC);
CREATE OR REPLACE VIEW notebook AS
SELECT jsonb_build_object(
 'completed', coalesce((SELECT jsonb_agg(id ORDER BY completed_at) FROM completions),'[]'),
 'favorites', coalesce((SELECT jsonb_agg(id ORDER BY saved_at DESC) FROM bookmarks),'[]'),
 'experiments',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'title',title,'data',payload,'time',saved_at) ORDER BY saved_at DESC) FROM runs),'[]')
) AS snapshot;

CREATE TABLE IF NOT EXISTS account (
 id uuid PRIMARY KEY, login text UNIQUE NOT NULL, created_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS login_session (
 account_id uuid PRIMARY KEY REFERENCES account ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
