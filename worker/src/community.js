import { matchGame, purgeChangelogCache } from "./changelogs.js";

const DISCORD = "https://discord.com/api/v10";
const FEEDBACK_COOLDOWN_SEC = 180;
const MAX_PREFS_BYTES = 8192;
const HWID_RE = /^[A-Za-z0-9:_-]{8,200}$/;
const VALID_BANNER_KINDS = new Set(["info", "good", "warn"]);
const enc = new TextEncoder();

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function getActiveBanner(env, gameId) {
  const nowSec = Math.floor(Date.now() / 1000);
  try {
    const res = await env.DB.prepare(
      "SELECT game_id, banner_id, kind, text, until_ts FROM banners WHERE game_id IN (?, 'all') AND until_ts > ?"
    ).bind(String(gameId), nowSec).all();
    const rows = res && Array.isArray(res.results) ? res.results : [];
    if (!rows.length) return null;
    const chosen = rows.find((r) => String(r.game_id) === String(gameId)) || rows[0];
    if (!chosen || !chosen.text) return null;
    return {
      id: String(chosen.banner_id),
      kind: VALID_BANNER_KINDS.has(chosen.kind) ? chosen.kind : "info",
      text: String(chosen.text).slice(0, 120),
      until: Number(chosen.until_ts),
    };
  } catch {
    return null;
  }
}

export async function setBanner(env, { gameId = "all", kind = "info", text = "", hours = 6 }) {
  const cleanText = String(text || "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (!cleanText) return { ok: false, error: "Banner text is required" };
  const cleanKind = VALID_BANNER_KINDS.has(kind) ? kind : "info";
  const hrs = Math.min(168, Math.max(0.25, Number(hours) || 6));
  const nowMs = Date.now();
  const untilTs = Math.floor(nowMs / 1000 + hrs * 3600);
  const bannerId = `${gameId}-${Math.floor(nowMs / 1000).toString(36)}`;

  await env.DB.prepare(
    "INSERT INTO banners (game_id, banner_id, kind, text, until_ts, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(game_id) DO UPDATE SET banner_id = excluded.banner_id, kind = excluded.kind, text = excluded.text, until_ts = excluded.until_ts, updated_at = excluded.updated_at"
  ).bind(String(gameId), bannerId, cleanKind, cleanText, untilTs, nowMs).run();

  await purgeChangelogCache(gameId === "all" ? null : [String(gameId)]);
  return { ok: true, gameId: String(gameId), status: { id: bannerId, kind: cleanKind, text: cleanText, until: untilTs } };
}

export async function clearBanner(env, gameId = "all") {
  if (gameId === "every") {
    await env.DB.prepare("DELETE FROM banners").run();
    await purgeChangelogCache(null);
    return { ok: true, cleared: "all" };
  }
  await env.DB.prepare("DELETE FROM banners WHERE game_id = ?").bind(String(gameId)).run();
  await purgeChangelogCache(gameId === "all" ? null : [String(gameId)]);
  return { ok: true, cleared: String(gameId) };
}

export async function handleStatus(req, env, url, json) {
  if (req.method === "GET") {
    const gameId = (url.searchParams.get("gameId") || "all").trim();
    const banner = await getActiveBanner(env, gameId);
    return json({ ok: true, status: banner }, 200, "public, max-age=30");
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const expected = (env.CHANGELOG_SYNC_KEY || env.STATS_API_KEY || "").trim();
  const provided = (req.headers.get("X-Admin-Key") || req.headers.get("X-Stats-Key") || "").trim();
  if (!expected || provided !== expected) return json({ error: "unauthorized" }, 401);

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return json({ error: "bad json" }, 400);

  let targetGameId = "all";
  if (body.gameId && /^\d{1,20}$/.test(String(body.gameId))) {
    targetGameId = String(body.gameId);
  } else if (body.game) {
    const m = matchGame(String(body.game));
    if (!m) return json({ error: `Unknown game: ${body.game}` }, 400);
    targetGameId = m.id;
  }

  if (body.clear) {
    const res = await clearBanner(env, body.gameId || body.game ? targetGameId : "every");
    return json(res);
  }

  const res = await setBanner(env, {
    gameId: targetGameId,
    kind: body.kind || "info",
    text: body.text || "",
    hours: body.hours || 6,
  });
  return json(res, res.ok ? 200 : 400);
}

export async function handleFeedback(req, env, json) {
  if (env.ENABLE_FEEDBACK !== "1") return json({ ok: false, error: "disabled" }, 403);
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const raw = await req.text().catch(() => "");
  if (!raw || raw.length > 4096) return json({ ok: false, error: "bad body" }, 400);

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: "bad json" }, 400);
  }
  if (!body || typeof body !== "object") return json({ ok: false, error: "bad json" }, 400);

  const kind = body.kind === "idea" ? "idea" : body.kind === "bug" ? "bug" : null;
  if (!kind) return json({ ok: false, error: "Invalid kind" }, 400);

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (text.length < 10 || text.length > 600) {
    return json({ ok: false, error: "Message must be 10 to 600 characters" }, 400);
  }

  const gameId = /^\d{1,20}$/.test(String(body.gameId ?? "0")) ? String(body.gameId ?? "0") : "0";
  const ver = String(body.ver || "").trim().slice(0, 24);
  const executor = String(body.executor || "Unknown").replace(/[\r\n]/g, " ").trim().slice(0, 48) || "Unknown";

  const ip = (req.headers.get("CF-Connecting-IP") || "unknown").trim();
  const ipHash = (await sha256Hex(`fb:${ip}:${env.SESSION_SECRET || "md"}`)).slice(0, 24);
  const rlKey = `rl:fb:${ipHash}`;
  const nowSec = Math.floor(Date.now() / 1000);

  try {
    const row = await env.DB.prepare("SELECT last_ts FROM rate_limits WHERE k = ?").bind(rlKey).first();
    if (row && nowSec - Number(row.last_ts) < FEEDBACK_COOLDOWN_SEC) {
      const wait = Math.max(1, FEEDBACK_COOLDOWN_SEC - (nowSec - Number(row.last_ts)));
      return json({ ok: false, wait }, 429);
    }
    await env.DB.prepare(
      "INSERT INTO rate_limits (k, last_ts, count) VALUES (?, ?, 1) ON CONFLICT(k) DO UPDATE SET last_ts = excluded.last_ts, count = count + 1"
    ).bind(rlKey, nowSec).run();
  } catch {}

  try {
    await env.DB.prepare(
      "INSERT INTO feedback (kind, game_id, ver, executor, text, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(kind, gameId, ver, executor, text, ipHash, Date.now()).run();
  } catch {}

  const token = (env.CHANGELOG_BOT_TOKEN || "").trim();
  const channelId = (env.FEEDBACK_CHANNEL_ID || env.CHANGELOG_LOG_CHANNEL_ID || "").trim();
  if (token && channelId) {
    const matched = matchGame(gameId);
    const gameLabel = matched ? `${matched.name} (\`${gameId}\`)` : `\`${gameId}\``;
    const isBug = kind === "bug";
    try {
      await fetch(`${DISCORD}/channels/${channelId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bot ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          allowed_mentions: { parse: [] },
          embeds: [
            {
              color: isBug ? 0xef4444 : 0x3b82f6,
              title: isBug ? "In-Game Bug Report" : "In-Game Feature Idea",
              description: text,
              fields: [
                { name: "Game", value: gameLabel, inline: true },
                { name: "Executor", value: executor, inline: true },
                { name: "Version", value: ver || "Unknown", inline: true },
              ],
              footer: { text: `Sender: ${ipHash.slice(0, 8)} • api.moondiety.com` },
              timestamp: new Date().toISOString(),
            },
          ],
        }),
        signal: AbortSignal.timeout(6000),
      });
    } catch {}
  }

  return json({ ok: true });
}

export async function handlePrefs(req, env, url, json) {
  const hwid = (url.searchParams.get("hwid") || req.headers.get("X-Moondiety-Hwid") || "").trim();
  if (!HWID_RE.test(hwid)) return json({ ok: false, error: "Invalid hwid" }, 400);

  const dev = await env.DB.prepare("SELECT discord_id FROM devices WHERE hwid = ?").bind(hwid).first().catch(() => null);
  if (!dev || !dev.discord_id) return json({ ok: false, verified: false }, 401);
  const discordId = String(dev.discord_id);

  if (req.method === "GET") {
    const row = await env.DB.prepare("SELECT data, updated_at FROM user_prefs WHERE discord_id = ?").bind(discordId).first().catch(() => null);
    if (!row) return json({ ok: true, prefs: null, updatedAt: 0 });
    let prefs = null;
    try {
      prefs = JSON.parse(row.data);
    } catch {}
    return json({ ok: true, prefs, updatedAt: Number(row.updated_at) || 0 });
  }

  if (req.method === "POST") {
    const raw = await req.text().catch(() => "");
    if (!raw || raw.length > MAX_PREFS_BYTES) return json({ ok: false, error: "Too large" }, 413);
    if (raw.toLowerCase().includes("http")) return json({ ok: false, error: "Links not allowed" }, 400);
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: "Invalid JSON" }, 400);
    }
    const prefs = parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed.prefs && typeof parsed.prefs === "object" && !Array.isArray(parsed.prefs) ? parsed.prefs : parsed)
      : null;
    if (!prefs) return json({ ok: false, error: "Invalid prefs" }, 400);
    const encoded = JSON.stringify(prefs);
    if (encoded.length > MAX_PREFS_BYTES) return json({ ok: false, error: "Too large" }, 413);

    const now = Date.now();
    await env.DB.prepare(
      "INSERT INTO user_prefs (discord_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(discord_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
    ).bind(discordId, encoded, now).run();
    return json({ ok: true, updatedAt: now });
  }

  return json({ error: "Method not allowed" }, 405);
}
