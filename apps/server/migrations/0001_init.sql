CREATE TABLE IF NOT EXISTS app_policy (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  min_supported_version_code INTEGER NOT NULL DEFAULT 1,
  latest_version_code INTEGER NOT NULL DEFAULT 1,
  latest_version_name TEXT NOT NULL DEFAULT '1.0.0',
  require_online_every_launch INTEGER NOT NULL DEFAULT 0,
  require_invite_code INTEGER NOT NULL DEFAULT 0,
  maintenance_mode INTEGER NOT NULL DEFAULT 0,
  policy_message TEXT NOT NULL DEFAULT '',
  update_url TEXT NOT NULL DEFAULT ''
);

INSERT OR IGNORE INTO app_policy (
  id,
  min_supported_version_code,
  latest_version_code,
  latest_version_name,
  require_online_every_launch,
  require_invite_code,
  maintenance_mode,
  policy_message,
  update_url
) VALUES (
  1,
  1,
  1,
  '1.0.0',
  0,
  0,
  0,
  '',
  ''
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  recovery_code_hash TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  token_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
