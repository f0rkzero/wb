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

CREATE TABLE IF NOT EXISTS kv (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meta (
  k TEXT PRIMARY KEY,
  v INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO meta (k, v) VALUES ('users_count', (SELECT COUNT(*) FROM users));

CREATE TRIGGER IF NOT EXISTS trg_users_inc AFTER INSERT ON users BEGIN
  INSERT INTO meta (k, v) VALUES ('users_count', 1) ON CONFLICT(k) DO UPDATE SET v = v + 1;
END;

CREATE TRIGGER IF NOT EXISTS trg_users_dec AFTER DELETE ON users BEGIN
  UPDATE meta SET v = MAX(0, v - 1) WHERE k = 'users_count';
END;

CREATE TABLE IF NOT EXISTS changelogs (
  msg_id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  game_name TEXT NOT NULL,
  ver TEXT NOT NULL,
  date TEXT NOT NULL,
  ts INTEGER NOT NULL,
  changes TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_changelogs_game_ts ON changelogs(game_id, ts DESC, msg_id DESC);

CREATE TABLE IF NOT EXISTS changelog_versions (
  game_id TEXT PRIMARY KEY,
  flow_ver INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
