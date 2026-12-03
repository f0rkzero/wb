# Moondiety Stats Bridge (ApexNodes -> Dashboard)

Your friend only needs to store stats on `/ping` and add **2 small GET endpoints** on `c-pl-1.apexnodes.xyz:10002`.
`loader.lua` **already sends everything needed** every 60 seconds (`hwid`, `gameId`, `placeId`, `id`, `userId`, `name`), so no loader update is required later.

## 1. Rules when `/ping` arrives
1. Normalize `hwid`: strip everything except `[A-Za-z0-9:_-]` and trim to 200 chars (`hwid.replace(/[^A-Za-z0-9:_-]/g, "").slice(0, 200)`). Skip if shorter than 8 chars.
2. Anti-spoof time credit: track `last_ping_at` per `hwid`.
   - If `now - last_ping_at < 30` seconds, ignore the ping.
   - Otherwise credit `Math.min(90, now - last_ping_at)` seconds to `playtime_sec` (first ping credits `60` seconds and increments `runs` when `sessionId` (`body.id`) changes).
3. Track unique `gameId` (or `"Universal"` if missing) per `hwid` and increment per-game seconds to pick `topGame`.
4. Track daily streak: compare UTC `YYYY-MM-DD` date (`today` vs `last_day`). Same day = no change, yesterday = `streak_days + 1`, older = reset to `1`.

## 2. Two endpoints to expose (protected by `X-Stats-Key`)

Require header `X-Stats-Key: <YOUR_SECRET>` on both endpoints (return `401` if wrong/missing).

### `GET /stats/user?hwids=HWID1,HWID2`
Combines stats across all linked HWIDs of one Discord user.
```json
{
  "playtimeSec": 54200,
  "gamesPlayed": 6,
  "runs": 42,
  "streakDays": 5,
  "topGame": "Blox Fruits"
}
```

### `GET /stats/leaderboard?sort=playtime&limit=100`
Valid `sort` values: `playtime`, `games`, `runs`, `streak`. Returns up to `limit` (100) HWIDs sorted descending so the Cloudflare Worker can join them with verified Discord profiles.
```json
{
  "entries": [
    {
      "hwid": "ABC123...",
      "playtimeSec": 182400,
      "gamesPlayed": 11,
      "runs": 134,
      "streakDays": 9,
      "topGame": "99 Nights"
    }
  ]
}
```

## 3. Copy-paste Node.js example (works with `better-sqlite3` or any Express server)

```js
const STATS_KEY = process.env.STATS_API_KEY || "change-this-secret";
const cleanHwid = (v) => String(v || "").replace(/[^A-Za-z0-9:_-]/g, "").slice(0, 200);
const SORT_SQL = {
  playtime: "playtime_sec DESC",
  games: "games_played DESC, playtime_sec DESC",
  runs: "runs DESC, playtime_sec DESC",
  streak: "streak_days DESC, playtime_sec DESC",
};

function checkKey(req, res, next) {
  if (req.get("X-Stats-Key") !== STATS_KEY) return res.status(401).json({ error: "unauthorized" });
  next();
}

function recordPing(db, body) {
  const hwid = cleanHwid(body.hwid);
  if (hwid.length < 8) return;
  const now = Math.floor(Date.now() / 1000);
  const today = new Date().toISOString().slice(0, 10);
  const yday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const gameName = String(body.gameName || body.gameId || "Universal").slice(0, 60);
  const sessId = String(body.id || "").slice(0, 80);

  const row = db.get(hwid) || {
    hwid, playtime_sec: 0, runs: 0, last_sess: "", last_ping: 0,
    last_day: "", streak_days: 0, games: {},
  };

  const dt = now - row.last_ping;
  if (row.last_ping && dt < 30) return;

  const addSec = row.last_ping ? Math.min(90, dt) : 60;
  row.playtime_sec += addSec;
  if (sessId && sessId !== row.last_sess) {
    row.runs += 1;
    row.last_sess = sessId;
  }
  if (row.last_day !== today) {
    row.streak_days = row.last_day === yday ? row.streak_days + 1 : 1;
    row.last_day = today;
  }
  row.games[gameName] = (row.games[gameName] || 0) + addSec;
  row.last_ping = now;
  db.save(row);
}

app.get("/stats/user", checkKey, (req, res) => {
  const hwids = String(req.query.hwids || "").split(",").map(cleanHwid).filter((h) => h.length >= 8);
  const rows = hwids.map((h) => db.get(h)).filter(Boolean);
  let playtimeSec = 0, runs = 0, streakDays = 0;
  const gameTotals = {};
  for (const r of rows) {
    playtimeSec += r.playtime_sec || 0;
    runs += r.runs || 0;
    streakDays = Math.max(streakDays, r.streak_days || 0);
    for (const [g, s] of Object.entries(r.games || {})) {
      gameTotals[g] = (gameTotals[g] || 0) + s;
    }
  }
  const top = Object.entries(gameTotals).sort((a, b) => b[1] - a[1])[0];
  res.json({
    playtimeSec,
    gamesPlayed: Object.keys(gameTotals).length,
    runs,
    streakDays,
    topGame: top ? top[0] : "",
  });
});

app.get("/stats/leaderboard", checkKey, (req, res) => {
  const sort = SORT_SQL[req.query.sort] ? req.query.sort : "playtime";
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 100));
  const items = db.all().map((r) => {
    const top = Object.entries(r.games || {}).sort((a, b) => b[1] - a[1])[0];
    return {
      hwid: r.hwid,
      playtimeSec: r.playtime_sec || 0,
      gamesPlayed: Object.keys(r.games || {}).length,
      runs: r.runs || 0,
      streakDays: r.streak_days || 0,
      topGame: top ? top[0] : "",
    };
  });
  const key = { playtime: "playtimeSec", games: "gamesPlayed", runs: "runs", streak: "streakDays" }[sort];
  items.sort((a, b) => b[key] - a[key] || b.playtimeSec - a.playtimeSec);
  res.json({ entries: items.slice(0, limit) });
});
```

## 4. Two steps on Cloudflare to flip stats live (zero frontend edits needed)

1. In **Cloudflare Dashboard -> D1 -> `moondiety-verify` -> Console**, run once:
   ```sql
   ALTER TABLE users ADD COLUMN hide_lb INTEGER DEFAULT 0;
   ```
2. In **Cloudflare Dashboard -> Workers & Pages -> `moondiety-verify` -> Settings -> Variables and Secrets**, add:
   - `STATS_API_URL` = `http://c-pl-1.apexnodes.xyz:10002` (prefer HTTPS URL if proxied, or IP/URL reachable by Cloudflare)
   - `STATS_API_KEY` (Secret) = same secret string your friend set in `X-Stats-Key`

As soon as those two variables are set, `/dashboard` switches automatically from `Coming soon` to live personal stats and Top 50 Global Ranking.
