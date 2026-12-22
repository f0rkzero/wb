import { GAMES, matchGame } from "./changelogs.js";

const DISCORD = "https://discord.com/api/v10";
const MAX_SHORT_BODY = 68 * 1024;
const MAX_SHORT_DATA = 64 * 1024;
const MAX_PRESET_BODY = 68 * 1024;
const MAX_PRESETS_PER_USER = 25;
const MAX_COMMUNITY_PER_USER = 10;
const PAGE_SIZE = 12;
const SHORT_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CACHE_ORIGIN = "https://api.moondiety.com/_cache/cfg";
const HWID_RE = /^[A-Za-z0-9:_-]{8,200}$/;
const SHORT_CODE_RE = /^\/api\/configs\/(MD-[A-Z0-9]{4,12})$/i;
const SHORT_LIKE_RE = /^\/api\/configs\/(MD-[A-Z0-9]{4,12})\/like$/i;
const SHORT_DEL_RE = /^\/api\/configs\/(MD-[A-Z0-9]{4,12})\/delete$/i;
const EXPLORE_RE = /^\/api\/configs\/explore$/;
const PUBLISH_RE = /^\/api\/configs\/publish$/;
const PUBLIC_LIST_RE = /^\/api\/configs\/public$/;
const PUBLIC_CODE_RE = /^\/api\/configs\/public\/([0-9]{10})$/;
const MINE_BASE_RE = /^\/api\/configs\/mine$/;
const MINE_ID_RE = /^\/api\/configs\/mine\/([0-9a-f]{32})$/;
const MINE_ACT_RE = /^\/api\/configs\/mine\/([0-9a-f]{32})\/(publish|unpublish|delete)$/;
const enc = new TextEncoder();

const GAME_BY_ID = new Map(GAMES.map((g) => [g.id, g]));

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomShortCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let out = "MD-";
  for (let i = 0; i < 6; i++) out += SHORT_ALPHABET[bytes[i] % SHORT_ALPHABET.length];
  return out;
}

function randomDigits10() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  let out = "";
  for (let i = 0; i < 10; i++) out += String(bytes[i] % 10);
  if (out[0] === "0") out = String(1 + (bytes[0] % 9)) + out.slice(1);
  return out;
}

function randomHex32() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function hasBlockedLink(str) {
  const low = String(str || "").toLowerCase();
  return low.includes("http") || low.includes("discord.gg/") || low.includes("discord.com/invite");
}

function isAdminUser(env, discordId) {
  if (!discordId) return false;
  const list = String(env.BANNER_ADMIN_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return list.includes(String(discordId));
}

function avatarUrl(uid, hash) {
  if (hash) return `https://cdn.discordapp.com/avatars/${uid}/${hash}.png?size=64`;
  try {
    const idx = Number((BigInt(String(uid)) >> 22n) % 6n);
    return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;
  } catch {
    return "https://moondiety.com/media/logo.png";
  }
}

async function readJsonLimited(req, maxBytes) {
  if (!req.body) return { error: "Expected JSON", status: 400 };
  const reader = req.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return { error: "Config is too large", status: 413 };
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }
  try {
    const parsed = JSON.parse(new TextDecoder().decode(merged));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { error: "Invalid JSON", status: 400 };
    return { ok: true, data: parsed };
  } catch {
    return { error: "Invalid JSON", status: 400 };
  }
}

async function checkUploadRate(env, req, bucket, limitPerWindow, windowSec) {
  const ip = (req.headers.get("CF-Connecting-IP") || "unknown").trim();
  const ipHash = (await sha256Hex(`${bucket}:${ip}:${env.SESSION_SECRET || "md"}`)).slice(0, 24);
  const key = `rl:${bucket}:${ipHash}`;
  const now = Math.floor(Date.now() / 1000);
  try {
    const row = await env.DB.prepare("SELECT last_ts, count FROM rate_limits WHERE k = ?").bind(key).first();
    if (row && now - Number(row.last_ts) < windowSec) {
      if (Number(row.count) >= limitPerWindow) {
        return { ok: false, wait: Math.max(1, windowSec - (now - Number(row.last_ts))) };
      }
      await env.DB.prepare("UPDATE rate_limits SET count = count + 1 WHERE k = ?").bind(key).run();
      return { ok: true };
    }
    await env.DB.prepare(
      "INSERT INTO rate_limits (k, last_ts, count) VALUES (?, ?, 1) ON CONFLICT(k) DO UPDATE SET last_ts = excluded.last_ts, count = 1"
    ).bind(key, now).run();
  } catch {}
  return { ok: true };
}

async function resolveOwner(req, env, getSession) {
  const ses = await getSession(req, env);
  if (ses && ses.discordId) return { discordId: String(ses.discordId), via: "cookie" };
  const hwid = (req.headers.get("X-Moondiety-Hwid") || "").trim();
  if (hwid && HWID_RE.test(hwid)) {
    const dev = await env.DB.prepare("SELECT discord_id FROM devices WHERE hwid = ?").bind(hwid).first().catch(() => null);
    if (dev && dev.discord_id) return { discordId: String(dev.discord_id), via: "hwid" };
  }
  return null;
}

async function fetchUserProfile(env, discordId) {
  const row = await env.DB.prepare("SELECT username, avatar FROM users WHERE discord_id = ?").bind(discordId).first().catch(() => null);
  return {
    username: (row && row.username) || "Verified User",
    avatar: row && row.avatar ? String(row.avatar) : null,
  };
}

function serializePresetRow(r, includeOwner = false) {
  let settings = {};
  try {
    settings = JSON.parse(r.settings);
  } catch {}
  const out = {
    id: r.id,
    name: r.name,
    universeId: r.universe_id,
    kind: r.kind || "ui",
    version: Number(r.version) || 1,
    settings,
    code: r.code || null,
    createdAt: Number(r.created_at) || 0,
    updatedAt: Number(r.updated_at) || 0,
  };
  if (includeOwner) out.ownerId = r.owner_id;
  return out;
}

function serializeCommunityRow(r, likedSet, viewerId, admin) {
  return {
    code: String(r.code),
    gameId: String(r.game_id),
    game: String(r.game_name || ""),
    kind: r.kind === "ui" ? "ui" : "script",
    title: String(r.title),
    description: String(r.description),
    author: String(r.author_name || "Player"),
    avatar: avatarUrl(r.author_id, r.author_avatar),
    likes: Math.max(0, Number(r.likes) || 0),
    uses: Math.max(0, Number(r.uses) || 0),
    liked: Boolean(likedSet && likedSet.has(String(r.code))),
    canDelete: Boolean(viewerId && (String(r.author_id) === String(viewerId) || admin)),
    createdAt: Number(r.created_at) || 0,
  };
}

function validatePresetBody(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 60) return { error: "Name must be 1 to 60 characters" };
  if (hasBlockedLink(name)) return { error: "Links are not allowed in config names" };

  const universeId = String(body.universeId ?? body.gameId ?? "").trim();
  if (!/^(?:0|[1-9][0-9]{0,15})$/.test(universeId)) return { error: "Enter a valid Universe ID" };

  const kind = body.kind === "script" ? "script" : "ui";
  const version = Number(body.version) || 1;
  const settings = body.settings;
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    return { error: "Invalid preset settings" };
  }

  if (kind === "ui" && version === 1 && "uiScale" in settings && "islandVisible" in settings && Object.keys(settings).length === 2) {
    if (typeof settings.uiScale !== "number" || settings.uiScale < 0.6 || settings.uiScale > 1.4 || typeof settings.islandVisible !== "boolean") {
      return { error: "Invalid interface preset" };
    }
  }

  const encoded = JSON.stringify(settings);
  if (encoded.length > MAX_SHORT_DATA) return { error: "Preset is too large" };
  if (hasBlockedLink(encoded)) return { error: "Links are not allowed in configs" };

  return { ok: true, name, universeId, kind, version, settingsJson: encoded };
}

export async function purgeConfigCache(gameId, code) {
  return purgeExploreCache(gameId, code);
}

async function purgeExploreCache(gameId, code) {
  if (typeof caches === "undefined" || !caches.default) return;
  try {
    const keys = [
      `${CACHE_ORIGIN}/explore?gameId=&kind=&sort=top&page=0`,
      `${CACHE_ORIGIN}/explore?gameId=&kind=&sort=new&page=0`,
      `${CACHE_ORIGIN}/explore?gameId=&kind=&sort=uses&page=0`,
      `${CACHE_ORIGIN}/explore?gameId=&kind=script&sort=top&page=0`,
      `${CACHE_ORIGIN}/explore?gameId=&kind=ui&sort=top&page=0`,
    ];
    if (gameId) {
      keys.push(
        `${CACHE_ORIGIN}/explore?gameId=${gameId}&kind=&sort=top&page=0`,
        `${CACHE_ORIGIN}/explore?gameId=${gameId}&kind=&sort=new&page=0`,
        `${CACHE_ORIGIN}/explore?gameId=${gameId}&kind=script&sort=top&page=0`,
        `${CACHE_ORIGIN}/explore?gameId=${gameId}&kind=ui&sort=top&page=0`
      );
    }
    if (code) keys.push(`${CACHE_ORIGIN}/short/${code.toUpperCase()}`);
    await Promise.all(keys.map((k) => caches.default.delete(new Request(k))));
  } catch {}
}

async function purgePublicCache(code) {
  if (typeof caches === "undefined" || !caches.default) return;
  try {
    await caches.default.delete(new Request(`${CACHE_ORIGIN}/api/configs/public`));
    await caches.default.delete(new Request(`${CACHE_ORIGIN}/api/configs/public?universeId=&page=0`));
    if (code) await caches.default.delete(new Request(`${CACHE_ORIGIN}/api/configs/public/${code}`));
  } catch {}
}

async function notifyNewCommunityConfig(env, item) {
  const token = (env.CHANGELOG_BOT_TOKEN || "").trim();
  const ch = (env.CHANGELOG_LOG_CHANNEL_ID || "").trim();
  if (!token || !ch) return;
  await fetch(`${DISCORD}/channels/${ch}/messages`, {
    method: "POST",
    headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      allowed_mentions: { parse: [] },
      embeds: [{
        color: 0xeb1e55,
        title: `New Community Config · ${item.code}`,
        description: `**${item.title}**\n${item.description}`,
        fields: [
          { name: "Game", value: `${item.game} (\`${item.gameId}\`)`, inline: true },
          { name: "Type", value: item.kind === "ui" ? "UI Look" : "Script Config", inline: true },
          { name: "Author", value: `<@${item.authorId}> (${item.author})`, inline: true },
        ],
        footer: { text: `Remove anytime with /config code:${item.code} delete:true` },
        timestamp: new Date().toISOString(),
      }],
    }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => {});
}

async function handleShortCreate(req, env, json) {
  const rl = await checkUploadRate(env, req, "shortcfg", 15, 600);
  if (!rl.ok) return json({ error: "Slow down a bit", wait: rl.wait }, 429);

  const parsed = await readJsonLimited(req, MAX_SHORT_BODY);
  if (!parsed.ok) return json({ error: parsed.error }, parsed.status);

  const body = parsed.data;
  const gameId = String(body.gameId ?? "0").trim();
  if (!/^\d{1,20}$/.test(gameId)) return json({ error: "Invalid gameId" }, 400);

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "config";
  if (!name || hasBlockedLink(name)) return json({ error: "Invalid config name" }, 400);

  const data = typeof body.data === "string" ? body.data.trim() : "";
  if (!data || data.length > MAX_SHORT_DATA) return json({ error: "Config data must be 1B to 64KB" }, 400);
  if (hasBlockedLink(data)) return json({ error: "Links are not allowed in configs" }, 400);

  const kind = body.kind === "ui" ? "ui" : "script";
  const dataHash = await sha256Hex(`${gameId}\n${data}`);
  const now = Date.now();

  try {
    const existing = await env.DB.prepare(
      "SELECT code FROM cloud_short_configs WHERE game_id = ? AND data_hash = ? LIMIT 1"
    ).bind(gameId, dataHash).first();
    if (existing && existing.code) {
      await env.DB.prepare("UPDATE cloud_short_configs SET updated_at = ? WHERE code = ?").bind(now, existing.code).run().catch(() => {});
      return json({ code: existing.code });
    }

    for (let attempt = 0; attempt < 6; attempt++) {
      const code = randomShortCode();
      try {
        await env.DB.prepare(
          "INSERT INTO cloud_short_configs (code, game_id, name, data, data_hash, kind, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(code, gameId, name, data, dataHash, kind, now, now).run();
        return json({ code });
      } catch (err) {
        if (attempt === 5) throw err;
      }
    }
  } catch {
    return json({ error: "Cloud Configs storage error" }, 500);
  }
  return json({ error: "Could not allocate code" }, 500);
}

async function handleShortGet(codeRaw, env, json, ctx) {
  const code = codeRaw.toUpperCase();
  const cacheKey = new Request(`${CACHE_ORIGIN}/short/${code}`);
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const hit = await caches.default.match(cacheKey);
      if (hit) {
        const cached = await hit.json();
        if (cached && cached.title) {
          const bumpHit = env.DB.prepare("UPDATE community_configs SET uses = uses + 1 WHERE code = ?").bind(code).run().catch(() => {});
          if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(bumpHit);
        }
        return json(cached, 200, "public, max-age=300");
      }
    }
  } catch {}

  const comm = await env.DB.prepare(
    "SELECT code, game_id, game_name, kind, title, description, data, author_name, likes, uses FROM community_configs WHERE code = ?"
  ).bind(code).first().catch(() => null);

  if (comm) {
    const bump = env.DB.prepare("UPDATE community_configs SET uses = uses + 1 WHERE code = ?").bind(code).run().catch(() => {});
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(bump);
    else await bump;

    const payload = {
      code: String(comm.code),
      gameId: String(comm.game_id),
      game: String(comm.game_name || ""),
      kind: comm.kind === "ui" ? "ui" : "script",
      name: String(comm.title),
      title: String(comm.title),
      description: String(comm.description),
      author: String(comm.author_name || "Player"),
      likes: Number(comm.likes) || 0,
      uses: (Number(comm.uses) || 0) + 1,
      data: String(comm.data),
    };
    try {
      if (typeof caches !== "undefined" && caches.default) {
        await caches.default.put(
          cacheKey,
          new Response(JSON.stringify(payload), {
            headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" },
          })
        );
      }
    } catch {}
    return json(payload, 200, "public, max-age=300");
  }

  const row = await env.DB.prepare(
    "SELECT game_id, name, data, kind FROM cloud_short_configs WHERE code = ?"
  ).bind(code).first().catch(() => null);
  if (!row) return json({ error: "Not found" }, 404);

  const payload = { code, gameId: String(row.game_id), name: String(row.name), data: String(row.data) };
  try {
    if (typeof caches !== "undefined" && caches.default) {
      await caches.default.put(
        cacheKey,
        new Response(JSON.stringify(payload), {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" },
        })
      );
    }
  } catch {}
  return json(payload, 200, "public, max-age=300");
}

async function handleExplore(req, env, url, getSession, json) {
  const gameId = (url.searchParams.get("gameId") || url.searchParams.get("universeId") || "").trim();
  if (gameId && !/^\d{1,20}$/.test(gameId)) return json({ error: "Invalid gameId" }, 400);
  const kindRaw = (url.searchParams.get("kind") || "").trim();
  const kind = kindRaw === "script" || kindRaw === "ui" ? kindRaw : "";
  const sortRaw = (url.searchParams.get("sort") || "top").trim();
  const sort = sortRaw === "new" || sortRaw === "uses" ? sortRaw : "top";
  const q = (url.searchParams.get("q") || "").trim().slice(0, 60);
  const mineOnly = url.searchParams.get("mine") === "1";
  const page = Math.max(0, Math.min(50, parseInt(url.searchParams.get("page") || "0", 10) || 0));
  const offset = page * PAGE_SIZE;

  const owner = await resolveOwner(req, env, getSession);
  if (mineOnly && !owner) return json({ error: "Sign in with Discord first" }, 401);

  const canCache = !owner && !q && !mineOnly;
  const cacheKey = canCache
    ? new Request(`${CACHE_ORIGIN}/explore?gameId=${gameId}&kind=${kind}&sort=${sort}&page=${page}`)
    : null;
  if (cacheKey) {
    try {
      if (typeof caches !== "undefined" && caches.default) {
        const hit = await caches.default.match(cacheKey);
        if (hit) return json(await hit.json(), 200, "public, max-age=60");
      }
    } catch {}
  }

  let where = [];
  let binds = [];
  if (gameId) {
    where.push("game_id = ?");
    binds.push(gameId);
  }
  if (kind) {
    where.push("kind = ?");
    binds.push(kind);
  }
  if (mineOnly && owner) {
    where.push("author_id = ?");
    binds.push(owner.discordId);
  }
  if (q) {
    const likeQ = `%${q.toLowerCase()}%`;
    where.push("(LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(game_name) LIKE ? OR LOWER(author_name) LIKE ? OR UPPER(code) = ?)");
    binds.push(likeQ, likeQ, likeQ, likeQ, q.toUpperCase());
  }

  const orderSql = sort === "new"
    ? "created_at DESC"
    : sort === "uses"
      ? "uses DESC, likes DESC, created_at DESC"
      : "likes DESC, uses DESC, created_at DESC";
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const sql = `SELECT code, game_id, game_name, kind, title, description, author_id, author_name, author_avatar, likes, uses, created_at FROM community_configs ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`;

  const res = await env.DB.prepare(sql).bind(...binds, PAGE_SIZE + 1, offset).all().catch(() => ({ results: [] }));
  const rows = res && Array.isArray(res.results) ? res.results : [];
  const more = rows.length > PAGE_SIZE;
  const pageRows = rows.slice(0, PAGE_SIZE);

  let likedSet = null;
  if (owner && pageRows.length) {
    const codes = pageRows.map((r) => String(r.code));
    const ph = codes.map(() => "?").join(",");
    const lr = await env.DB.prepare(
      `SELECT code FROM config_likes WHERE user_id = ? AND code IN (${ph})`
    ).bind(owner.discordId, ...codes).all().catch(() => ({ results: [] }));
    likedSet = new Set((lr.results || []).map((x) => String(x.code)));
  }

  const admin = owner ? isAdminUser(env, owner.discordId) : false;
  const items = pageRows.map((r) => serializeCommunityRow(r, likedSet, owner ? owner.discordId : null, admin));
  const payload = { items, more, page, signedIn: Boolean(owner) };

  if (cacheKey) {
    try {
      if (typeof caches !== "undefined" && caches.default) {
        await caches.default.put(
          cacheKey,
          new Response(JSON.stringify(payload), {
            headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" },
          })
        );
      }
    } catch {}
    return json(payload, 200, "public, max-age=60");
  }
  return json(payload);
}

async function handleCommunityPublish(req, env, getSession, json, ctx) {
  const origin = req.headers.get("Origin");
  if (origin && origin !== env.SITE_ORIGIN && !(env.DEV && origin === "http://localhost:8080")) {
    return json({ error: "Invalid origin" }, 403);
  }
  const owner = await resolveOwner(req, env, getSession);
  if (!owner) return json({ error: "Verify or sign in with Discord first" }, 401);

  const rl = await checkUploadRate(env, req, "commpub", 6, 600);
  if (!rl.ok) return json({ error: "Slow down a bit before posting another config", wait: rl.wait }, 429);

  const parsed = await readJsonLimited(req, MAX_SHORT_BODY);
  if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
  const body = parsed.data;

  const title = typeof body.title === "string" ? body.title.replace(/\s+/g, " ").trim() : "";
  if (title.length < 3 || title.length > 50) return json({ error: "Title must be 3 to 50 characters" }, 400);
  if (hasBlockedLink(title)) return json({ error: "Links are not allowed in titles" }, 400);

  const description = typeof body.description === "string" ? body.description.replace(/\s+/g, " ").trim() : "";
  if (description.length < 10 || description.length > 240) {
    return json({ error: "Description must be 10 to 240 characters" }, 400);
  }
  if (hasBlockedLink(description)) return json({ error: "Links are not allowed in descriptions" }, 400);

  let gameId = String(body.gameId ?? body.universeId ?? "").trim();
  let kind = body.kind === "ui" ? "ui" : "script";
  let data = typeof body.data === "string" ? body.data.trim() : "";
  let preferredCode = "";

  const srcCode = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (srcCode && /^MD-[A-Z0-9]{4,12}$/.test(srcCode)) {
    const sc = await env.DB.prepare(
      "SELECT code, game_id, data, kind FROM cloud_short_configs WHERE code = ?"
    ).bind(srcCode).first().catch(() => null);
    if (!sc) return json({ error: `Short code ${srcCode} not found` }, 404);
    gameId = String(sc.game_id);
    data = String(sc.data);
    if (!body.kind) kind = sc.kind === "ui" ? "ui" : "script";
    preferredCode = String(sc.code);
  }

  if (!/^\d{1,20}$/.test(gameId)) return json({ error: "Pick a valid game" }, 400);
  if (!data || data.length > MAX_SHORT_DATA) return json({ error: "Config data must be 1B to 64KB" }, 400);
  if (hasBlockedLink(data)) return json({ error: "Links are not allowed in configs" }, 400);
  try {
    const check = JSON.parse(data);
    if (!check || typeof check !== "object") return json({ error: "Config data must be valid JSON" }, 400);
  } catch {
    return json({ error: "Config data must be valid JSON" }, 400);
  }

  const admin = isAdminUser(env, owner.discordId);
  if (!admin) {
    const cnt = await env.DB.prepare("SELECT COUNT(*) AS c FROM community_configs WHERE author_id = ?").bind(owner.discordId).first();
    if (Number(cnt?.c || 0) >= MAX_COMMUNITY_PER_USER) {
      return json({ error: `You can share up to ${MAX_COMMUNITY_PER_USER} configs. Delete an old one first.` }, 400);
    }
  }

  const dataHash = await sha256Hex(`${gameId}\n${data}`);
  const dup = await env.DB.prepare(
    "SELECT code FROM community_configs WHERE game_id = ? AND data_hash = ? LIMIT 1"
  ).bind(gameId, dataHash).first().catch(() => null);
  if (dup && dup.code) {
    return json({ error: `This exact config is already shared under ${dup.code}`, code: dup.code }, 409);
  }

  const known = GAME_BY_ID.get(gameId) || (body.game ? matchGame(String(body.game)) : null);
  const gameName = known ? known.name : (gameId === "0" ? "Universal" : `Game ${gameId}`);
  const profile = await fetchUserProfile(env, owner.discordId);
  const now = Date.now();

  let finalCode = "";
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = attempt === 0 && preferredCode ? preferredCode : randomShortCode();
    try {
      await env.DB.prepare(
        "INSERT INTO community_configs (code, game_id, game_name, kind, title, description, data, data_hash, author_id, author_name, author_avatar, likes, uses, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)"
      ).bind(
        candidate, gameId, gameName, kind, title, description, data, dataHash,
        owner.discordId, profile.username, profile.avatar, now, now
      ).run();
      finalCode = candidate;
      break;
    } catch (err) {
      if (attempt === 5) return json({ error: "Could not publish config" }, 500);
    }
  }

  await purgeExploreCache(gameId, finalCode);
  const saved = {
    code: finalCode,
    gameId,
    game: gameName,
    kind,
    title,
    description,
    author: profile.username,
    authorId: owner.discordId,
    avatar: avatarUrl(owner.discordId, profile.avatar),
    likes: 0,
    uses: 0,
    liked: false,
    canDelete: true,
    createdAt: now,
  };
  const notifyTask = notifyNewCommunityConfig(env, saved);
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(notifyTask);
  else await notifyTask;

  return json({ ok: true, code: finalCode, item: saved }, 201);
}

async function handleCommunityLike(codeRaw, req, env, getSession, json) {
  const origin = req.headers.get("Origin");
  if (origin && origin !== env.SITE_ORIGIN && !(env.DEV && origin === "http://localhost:8080")) {
    return json({ error: "Invalid origin" }, 403);
  }
  const owner = await resolveOwner(req, env, getSession);
  if (!owner) return json({ error: "Verify or sign in with Discord to like configs" }, 401);

  const code = codeRaw.toUpperCase();
  const cfg = await env.DB.prepare("SELECT code, game_id, likes FROM community_configs WHERE code = ?").bind(code).first().catch(() => null);
  if (!cfg) return json({ error: "Config not found" }, 404);

  const existing = await env.DB.prepare(
    "SELECT 1 AS ok FROM config_likes WHERE code = ? AND user_id = ?"
  ).bind(code, owner.discordId).first().catch(() => null);

  let liked;
  if (existing) {
    liked = false;
    await env.DB.batch([
      env.DB.prepare("DELETE FROM config_likes WHERE code = ? AND user_id = ?").bind(code, owner.discordId),
      env.DB.prepare("UPDATE community_configs SET likes = (SELECT COUNT(*) FROM config_likes WHERE code = ?) WHERE code = ?").bind(code, code),
    ]);
  } else {
    liked = true;
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO config_likes (code, user_id, created_at) VALUES (?, ?, ?)").bind(code, owner.discordId, Date.now()),
      env.DB.prepare("UPDATE community_configs SET likes = (SELECT COUNT(*) FROM config_likes WHERE code = ?) WHERE code = ?").bind(code, code),
    ]);
  }

  const updated = await env.DB.prepare("SELECT likes FROM community_configs WHERE code = ?").bind(code).first().catch(() => null);
  await purgeExploreCache(String(cfg.game_id), code);
  return json({ ok: true, liked, likes: Math.max(0, Number(updated?.likes ?? cfg.likes) || 0) });
}

async function handleCommunityDelete(codeRaw, req, env, getSession, json) {
  const origin = req.headers.get("Origin");
  if (origin && origin !== env.SITE_ORIGIN && !(env.DEV && origin === "http://localhost:8080")) {
    return json({ error: "Invalid origin" }, 403);
  }
  const owner = await resolveOwner(req, env, getSession);
  if (!owner) return json({ error: "Sign in with Discord first" }, 401);

  const code = codeRaw.toUpperCase();
  const cfg = await env.DB.prepare("SELECT code, game_id, author_id FROM community_configs WHERE code = ?").bind(code).first().catch(() => null);
  if (!cfg) return json({ error: "Config not found" }, 404);

  if (String(cfg.author_id) !== owner.discordId && !isAdminUser(env, owner.discordId)) {
    return json({ error: "You can only delete your own configs" }, 403);
  }

  await env.DB.batch([
    env.DB.prepare("DELETE FROM community_configs WHERE code = ?").bind(code),
    env.DB.prepare("DELETE FROM config_likes WHERE code = ?").bind(code),
  ]);
  await purgeExploreCache(String(cfg.game_id), code);
  return json({ ok: true });
}

export async function cloudConfigs(req, env, url, getSession, json, ctx) {
  const pathname = url.pathname.replace(/\/+$/, "");

  if (pathname === "/api/configs") {
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
    return handleShortCreate(req, env, json);
  }

  if (EXPLORE_RE.test(pathname)) {
    if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);
    return handleExplore(req, env, url, getSession, json);
  }

  if (PUBLISH_RE.test(pathname)) {
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
    return handleCommunityPublish(req, env, getSession, json, ctx);
  }

  const likeMatch = pathname.match(SHORT_LIKE_RE);
  if (likeMatch) {
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
    return handleCommunityLike(likeMatch[1], req, env, getSession, json);
  }

  const delMatch = pathname.match(SHORT_DEL_RE);
  if (delMatch) {
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
    return handleCommunityDelete(delMatch[1], req, env, getSession, json);
  }

  const shortMatch = pathname.match(SHORT_CODE_RE);
  if (shortMatch) {
    if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);
    return handleShortGet(shortMatch[1], env, json, ctx);
  }

  if (PUBLIC_LIST_RE.test(pathname)) {
    if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);
    const universeId = (url.searchParams.get("universeId") || url.searchParams.get("gameId") || "").trim();
    if (universeId && !/^(?:0|[1-9][0-9]{0,15})$/.test(universeId)) return json({ error: "Invalid universeId" }, 400);
    const kind = (url.searchParams.get("kind") || "").trim();
    const page = Math.max(0, Math.min(100, parseInt(url.searchParams.get("page") || "0", 10) || 0));
    const offset = page * PAGE_SIZE;

    const cacheKey = new Request(`${CACHE_ORIGIN}${pathname}?universeId=${encodeURIComponent(universeId)}&kind=${encodeURIComponent(kind)}&page=${page}`);
    try {
      if (typeof caches !== "undefined" && caches.default) {
        const hit = await caches.default.match(cacheKey);
        if (hit) return json(await hit.json(), 200, "public, max-age=60");
      }
    } catch {}

    let sql = "SELECT id, owner_id, name, universe_id, kind, version, settings, code, created_at, updated_at FROM cloud_presets WHERE code IS NOT NULL";
    const binds = [];
    if (universeId) {
      sql += " AND universe_id = ?";
      binds.push(universeId);
    }
    if (kind === "ui" || kind === "script") {
      sql += " AND kind = ?";
      binds.push(kind);
    }
    sql += " ORDER BY updated_at DESC LIMIT ? OFFSET ?";
    binds.push(PAGE_SIZE + 1, offset);

    const res = await env.DB.prepare(sql).bind(...binds).all().catch(() => ({ results: [] }));
    const rows = res && Array.isArray(res.results) ? res.results : [];
    const more = rows.length > PAGE_SIZE;
    const items = rows.slice(0, PAGE_SIZE).map((r) => serializePresetRow(r, false));
    const payload = { items, more, page };

    try {
      if (typeof caches !== "undefined" && caches.default) {
        await caches.default.put(
          cacheKey,
          new Response(JSON.stringify(payload), {
            headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" },
          })
        );
      }
    } catch {}
    return json(payload, 200, "public, max-age=60");
  }

  const pubCodeMatch = pathname.match(PUBLIC_CODE_RE);
  if (pubCodeMatch) {
    if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);
    const code = pubCodeMatch[1];
    const cacheKey = new Request(`${CACHE_ORIGIN}/api/configs/public/${code}`);
    try {
      if (typeof caches !== "undefined" && caches.default) {
        const hit = await caches.default.match(cacheKey);
        if (hit) return json(await hit.json(), 200, "public, max-age=60");
      }
    } catch {}

    const row = await env.DB.prepare(
      "SELECT id, owner_id, name, universe_id, kind, version, settings, code, created_at, updated_at FROM cloud_presets WHERE code = ?"
    ).bind(code).first().catch(() => null);
    if (!row) return json({ error: "Preset not found" }, 404);

    const payload = serializePresetRow(row, false);
    try {
      if (typeof caches !== "undefined" && caches.default) {
        await caches.default.put(
          cacheKey,
          new Response(JSON.stringify(payload), {
            headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" },
          })
        );
      }
    } catch {}
    return json(payload, 200, "public, max-age=60");
  }

  const reading = req.method === "GET";
  const writing = req.method === "POST";
  if (!reading && !writing) return json({ error: "Method not allowed" }, 405);

  const origin = req.headers.get("Origin");
  if (writing && origin && origin !== env.SITE_ORIGIN && !(env.DEV && origin === "http://localhost:8080")) {
    return json({ error: "Invalid origin" }, 403);
  }

  const owner = await resolveOwner(req, env, getSession);
  if (!owner) return json({ error: "Sign in with Discord first" }, 401);

  if (MINE_BASE_RE.test(pathname)) {
    if (reading) {
      const res = await env.DB.prepare(
        "SELECT id, owner_id, name, universe_id, kind, version, settings, code, created_at, updated_at FROM cloud_presets WHERE owner_id = ? ORDER BY updated_at DESC LIMIT ?"
      ).bind(owner.discordId, MAX_PRESETS_PER_USER).all().catch(() => ({ results: [] }));
      const items = (res.results || []).map((r) => serializePresetRow(r, false));
      return json({ items });
    }

    const parsed = await readJsonLimited(req, MAX_PRESET_BODY);
    if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
    const v = validatePresetBody(parsed.data);
    if (!v.ok) return json({ error: v.error }, 400);

    const cntRow = await env.DB.prepare("SELECT COUNT(*) AS c FROM cloud_presets WHERE owner_id = ?").bind(owner.discordId).first();
    if (Number(cntRow?.c || 0) >= MAX_PRESETS_PER_USER) {
      return json({ error: `Limit reached (${MAX_PRESETS_PER_USER} saved configs max)` }, 400);
    }

    const id = randomHex32();
    const now = Date.now();
    await env.DB.prepare(
      "INSERT INTO cloud_presets (id, owner_id, name, universe_id, kind, version, settings, code, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)"
    ).bind(id, owner.discordId, v.name, v.universeId, v.kind, v.version, v.settingsJson, now, now).run();

    const saved = await env.DB.prepare("SELECT * FROM cloud_presets WHERE id = ?").bind(id).first();
    return json(serializePresetRow(saved, false), 201);
  }

  const idMatch = pathname.match(MINE_ID_RE);
  if (idMatch && writing) {
    const id = idMatch[1];
    const existing = await env.DB.prepare("SELECT * FROM cloud_presets WHERE id = ? AND owner_id = ?").bind(id, owner.discordId).first();
    if (!existing) return json({ error: "Preset not found" }, 404);

    const parsed = await readJsonLimited(req, MAX_PRESET_BODY);
    if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
    const v = validatePresetBody(parsed.data);
    if (!v.ok) return json({ error: v.error }, 400);

    const now = Date.now();
    await env.DB.prepare(
      "UPDATE cloud_presets SET name = ?, kind = ?, version = ?, settings = ?, updated_at = ? WHERE id = ? AND owner_id = ?"
    ).bind(v.name, v.kind, v.version, v.settingsJson, now, id, owner.discordId).run();

    if (existing.code) await purgePublicCache(existing.code);
    const updated = await env.DB.prepare("SELECT * FROM cloud_presets WHERE id = ?").bind(id).first();
    return json(serializePresetRow(updated, false));
  }

  const actMatch = pathname.match(MINE_ACT_RE);
  if (actMatch && writing) {
    const [, id, action] = actMatch;
    const existing = await env.DB.prepare("SELECT * FROM cloud_presets WHERE id = ? AND owner_id = ?").bind(id, owner.discordId).first();
    if (!existing) return json({ error: "Preset not found" }, 404);

    if (action === "delete") {
      await env.DB.prepare("DELETE FROM cloud_presets WHERE id = ? AND owner_id = ?").bind(id, owner.discordId).run();
      await purgePublicCache(existing.code);
      return json({ ok: true });
    }
    if (action === "unpublish") {
      await env.DB.prepare("UPDATE cloud_presets SET code = NULL, updated_at = ? WHERE id = ? AND owner_id = ?").bind(Date.now(), id, owner.discordId).run();
      await purgePublicCache(existing.code);
      return json({ ok: true });
    }
    if (action === "publish") {
      if (existing.code) return json({ ok: true, code: existing.code });
      for (let attempt = 0; attempt < 6; attempt++) {
        const code = randomDigits10();
        try {
          await env.DB.prepare("UPDATE cloud_presets SET code = ?, updated_at = ? WHERE id = ? AND owner_id = ?").bind(code, Date.now(), id, owner.discordId).run();
          await purgePublicCache(code);
          return json({ ok: true, code });
        } catch (err) {
          if (attempt === 5) return json({ error: "Could not publish preset" }, 500);
        }
      }
    }
  }

  return json({ error: "Not found" }, 404);
}
