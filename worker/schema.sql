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

CREATE TABLE IF NOT EXISTS banners (
  game_id TEXT PRIMARY KEY,
  banner_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'info',
  text TEXT NOT NULL,
  until_ts INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  game_id TEXT NOT NULL,
  ver TEXT NOT NULL,
  executor TEXT NOT NULL,
  text TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback(created_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  k TEXT PRIMARY KEY,
  last_ts INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS cloud_short_configs (
  code TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  name TEXT NOT NULL,
  data TEXT NOT NULL,
  data_hash TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'script',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_short_cfg_hash ON cloud_short_configs(game_id, data_hash);
CREATE INDEX IF NOT EXISTS idx_short_cfg_game ON cloud_short_configs(game_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS cloud_presets (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  name TEXT NOT NULL,
  universe_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'ui',
  version INTEGER NOT NULL DEFAULT 1,
  settings TEXT NOT NULL,
  code TEXT UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_presets_owner ON cloud_presets(owner_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_presets_public ON cloud_presets(code, universe_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS user_prefs (
  discord_id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS community_configs (
  code TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  game_name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'script',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  data TEXT NOT NULL,
  data_hash TEXT NOT NULL,
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_avatar TEXT,
  likes INTEGER NOT NULL DEFAULT 0,
  uses INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_comm_cfg_top ON community_configs(game_id, likes DESC, uses DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comm_cfg_new ON community_configs(game_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comm_cfg_author ON community_configs(author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comm_cfg_all_top ON community_configs(likes DESC, uses DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS config_likes (
  code TEXT NOT NULL,
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (code, user_id)
);

CREATE INDEX IF NOT EXISTS idx_config_likes_user ON config_likes(user_id);

CREATE TABLE IF NOT EXISTS verify_daily (
  day TEXT PRIMARY KEY,
  new_users INTEGER NOT NULL DEFAULT 0,
  auto_joined INTEGER NOT NULL DEFAULT 0,
  left_detected INTEGER NOT NULL DEFAULT 0,
  pulled_back INTEGER NOT NULL DEFAULT 0,
  pull_failed INTEGER NOT NULL DEFAULT 0
);
