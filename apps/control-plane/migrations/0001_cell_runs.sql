CREATE TABLE IF NOT EXISTS cell_runs (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  prompt TEXT NOT NULL,
  repo_url TEXT,
  repo_ref TEXT,
  provider TEXT NOT NULL,
  model TEXT,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  runner_id TEXT,
  claimed_at TEXT,
  last_heartbeat_at TEXT,
  timeout_at TEXT,
  cleanup_started_at TEXT,
  cleanup_finished_at TEXT,
  result_summary TEXT,
  exit_code INTEGER,
  error TEXT,
  created_at TEXT NOT NULL,
  started_at TEXT,
  finished_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_cell_runs_status_created_at
  ON cell_runs (status, created_at);

CREATE INDEX IF NOT EXISTS idx_cell_runs_runner_id
  ON cell_runs (runner_id);
