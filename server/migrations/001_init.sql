-- A job is one posting to analyse. The queue is this table: workers claim rows
-- with SELECT ... FOR UPDATE SKIP LOCKED, so several workers never take the same
-- job and a slow analysis never blocks the HTTP request that created it.
CREATE TABLE IF NOT EXISTS analyses (
  id          uuid PRIMARY KEY,
  status      text NOT NULL DEFAULT 'pending',
  posting     text NOT NULL,
  question    text,
  result      jsonb,
  error       text,
  attempts    integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  started_at  timestamptz,
  finished_at timestamptz
);

CREATE INDEX IF NOT EXISTS analyses_status_created_idx ON analyses (status, created_at);
