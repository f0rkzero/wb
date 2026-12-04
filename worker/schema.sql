CREATE TABLE IF NOT EXISTS users (
  discord_id TEXT PRIMARY KEY,
  username TEXT,
  avatar TEXT,
  created_at INTEGER,
  last_seen INTEGER,
  hide_lb INTEGER DEFAULT 0,
  refresh_tok TEXT,
  left_at INTEGER
);

CREATE TABLE IF NOT EXISTS devices (
  hwid TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  linked_at INTEGER,
  last_seen INTEGER
);

CREATE INDEX IF NOT EXISTS idx_devices_discord_id ON devices(discord_id);
CREATE INDEX IF NOT EXISTS idx_users_rejoin ON users(left_at);
