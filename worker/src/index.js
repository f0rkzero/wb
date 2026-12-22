import { cloudConfigs } from "./cloud-configs.js";
import { handleChangelogs, syncChangelogs } from "./changelogs.js";
import { handleDiscordInteractions, registerDiscordCommands } from "./discord-commands.js";
import { handleFeedback, handleStatus, handlePrefs } from "./community.js";

const HWID_RE = /^[A-Za-z0-9:_-]{8,200}$/;
const MAX_DEVICES = 8;
const DISCORD = "https://discord.com/api/v10";
const STATS_SORTS = new Set(["playtime", "games", "runs", "streak"]);
const SORT_FIELD = { playtime: "playtimeSec", games: "gamesPlayed", runs: "runs", streak: "streakDays" };
const PULL_BATCH = 8;
const SWEEP_BATCH = 40;
const SWEEP_DELAY_MS = 120;
const STATUS_CACHE_TTL = 600;
const LAST_SEEN_STALE_MS = 10 * 60 * 1000;
const LB_LIMIT = 10000;
const enc = new TextEncoder();
const sleep = (ms) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function hmacKey(env) {
  return crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function aesKey(env) {
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(env.TOKEN_SECRET || env.SESSION_SECRET));
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function encryptTok(env, plain) {
  if (!plain) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(env), enc.encode(plain));
  return "v1." + b64(iv) + "." + b64(ct);
}

async function decryptTok(env, tok) {
  if (!tok || typeof tok !== "string" || !tok.startsWith("v1.")) return null;
  const parts = tok.split(".");
  if (parts.length !== 3) return null;
  try {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(parts[1]) }, await aesKey(env), unb64(parts[2]));
    return new TextDecoder().decode(pt);
  } catch {
    return null;
  }
}

async function sign(env, data) {
  const body = b64(enc.encode(JSON.stringify(data)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(body));
  return body + "." + b64(sig);
}

async function unsignState(env, tok) {
  if (!tok) return { ok: false, reason: "bad" };
  const [body, sig] = tok.split(".");
  if (!body || !sig) return { ok: false, reason: "bad" };
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(env), unb64(sig), enc.encode(body));
    if (!ok) return { ok: false, reason: "bad" };
    const data = JSON.parse(new TextDecoder().decode(unb64(body)));
    if (!data.exp || data.exp < Date.now()) return { ok: false, reason: "expired" };
    return { ok: true, data };
  } catch {
    return { ok: false, reason: "bad" };
  }
}

async function unsign(env, tok) {
  const res = await unsignState(env, tok);
  return res.ok ? res.data : null;
}

function getCookie(req, name) {
  const raw = req.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

function cookie(name, val, age, httpOnly = true) {
  return `${name}=${val}; Max-Age=${age}; Path=/; Domain=.moondiety.com;${httpOnly ? " HttpOnly;" : ""} Secure; SameSite=Lax`;
}

function cors(req, env, res) {
  const origin = req.headers.get("Origin");
  if (origin !== "https://moondiety.com" && !(env.DEV && origin === "http://localhost:8080")) return res;
  res.headers.set("Access-Control-Allow-Origin", origin);
  res.headers.set("Access-Control-Allow-Credentials", "true");
  res.headers.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type, X-Moondiety-Hwid");
  res.headers.append("Vary", "Origin");
  return res;
}

function json(data, status = 200, cacheControl = "no-store") {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": cacheControl },
  });
}

function go(url, cookies = []) {
  const res = new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store" } });
  for (const c of cookies) res.headers.append("Set-Cookie", c);
  return res;
}

const fail = (env, why, cookies, code) =>
  go(`${env.SITE_ORIGIN}/verified?error=${why}${code ? "&code=" + encodeURIComponent(code) : ""}`, cookies);

function rand() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return b64(a);
}

async function getSession(req, env) {
  const ses = await unsign(env, getCookie(req, "mv_session"));
  return ses && ses.discordId ? ses : null;
}

async function fetchDiscordRetry(url, init) {
  let r = await fetch(url, init);
  if (r.status === 429) {
    const retryAfter = parseFloat(r.headers.get("Retry-After") || "0");
    if (retryAfter > 0 && retryAfter <= 2.5) {
      await sleep(Math.ceil(retryAfter * 1000) + 120);
      r = await fetch(url, init);
    }
  }
  return r;
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

async function bumpVerifyMetric(env, col, amount = 1) {
  const day = todayKey();
  const metaKey = `verify_${col}`;
  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO verify_daily (day, ${col}) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET ${col} = ${col} + excluded.${col}`
      ).bind(day, amount),
      env.DB.prepare(
        "INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = v + excluded.v"
      ).bind(metaKey, amount),
    ]);
  } catch {}
}

function memberCacheReq(uid) {
  return new Request(`https://api.moondiety.com/_cache/member-ok/${uid}`);
}

async function login(req, env, url) {
  const next = url.searchParams.get("next") || "";
  const hwid = url.searchParams.get("hwid") || "";
  const isWeb = next === "dashboard" || next === "leaderboard" || next === "cloud-configs" || next === "config";
  let payload;
  if (isWeb) {
    payload = { mode: next };
  } else {
    if (!HWID_RE.test(hwid)) return fail(env, "bad");
    payload = { hwid };
  }
  const nonce = rand();
  const ttlSec = isWeb ? 600 : 1800;
  const tok = await sign(env, { state: nonce, ...payload, exp: Date.now() + ttlSec * 1000 });
  const q = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    redirect_uri: `${env.API_ORIGIN}/auth/callback`,
    response_type: "code",
    scope: "identify guilds.join",
    state: isWeb ? nonce : tok,
  });
  return go(`https://discord.com/oauth2/authorize?${q}`, [cookie("mv_state", tok, ttlSec)]);
}

async function callback(req, env, url) {
  const clear = cookie("mv_state", "", 0);
  const state = url.searchParams.get("state") || "";
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error") || !code) return fail(env, "denied", [clear]);

  let st = null;
  let isWeb = false;
  if (state.includes(".")) {
    const paramRes = await unsignState(env, state);
    if (!paramRes.ok) {
      const tag = paramRes.reason === "expired" ? "expired" : "bad";
      console.error("[verify_fail]", tag, "st_param", state.length);
      return fail(env, tag, [clear], tag === "expired" ? "st_exp" : "st_sig");
    }
    st = paramRes.data;
  } else {
    const cookieRes = await unsignState(env, getCookie(req, "mv_state"));
    if (!cookieRes.ok) {
      const tag = cookieRes.reason === "expired" ? "expired" : "bad";
      console.error("[verify_fail]", tag, "st_cookie", Boolean(getCookie(req, "mv_state")));
      return fail(env, tag, [clear], tag === "expired" ? "ck_exp" : "ck_miss");
    }
    if (!state || cookieRes.data.state !== state) {
      console.error("[verify_fail]", "bad", "ck_mismatch");
      return fail(env, "bad", [clear], "ck_mis");
    }
    st = cookieRes.data;
    isWeb = st.mode === "dashboard" || st.mode === "leaderboard" || st.mode === "dash" || st.mode === "cloud-configs" || st.mode === "config";
  }
  if (!st || (!isWeb && !HWID_RE.test(st.hwid || ""))) {
    console.error("[verify_fail]", "bad", "st_hwid");
    return fail(env, "bad", [clear], "st_hwid");
  }

  const tr = await fetchDiscordRetry(`${DISCORD}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      client_secret: env.DISCORD_CLIENT_SECRET,
      grant_type: "authorization_code",
      code,
      redirect_uri: `${env.API_ORIGIN}/auth/callback`,
    }),
  });
  if (tr.status === 429) return fail(env, "busy", [clear], "tok_429");
  if (!tr.ok) {
    const terr = await tr.json().catch(() => null);
    const tcode = `tok_${tr.status}${terr && terr.error ? "_" + terr.error : ""}`;
    console.error("[verify_fail]", "bad", tcode);
    return fail(env, "bad", [clear], tcode);
  }
  const { access_token: tok, refresh_token: rtok } = await tr.json();

  const mr = await fetchDiscordRetry(`${DISCORD}/users/@me`, { headers: { Authorization: `Bearer ${tok}` } });
  if (mr.status === 429) return fail(env, "busy", [clear], "me_429");
  if (!mr.ok) {
    console.error("[verify_fail]", "bad", `me_${mr.status}`);
    return fail(env, "bad", [clear], `me_${mr.status}`);
  }
  const user = await mr.json();
  const uid = user.id;

  if (!isWeb) {
    const have = await env.DB.prepare("SELECT discord_id FROM devices WHERE hwid = ?").bind(st.hwid).first();
    if (!have || have.discord_id !== uid) {
      const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM devices WHERE discord_id = ?").bind(uid).first();
      if (row && row.n >= MAX_DEVICES) return fail(env, "full", [clear], "dev_full");
    }
  }

  const gm = await fetchDiscordRetry(`${DISCORD}/guilds/${env.GUILD_ID}/members/${uid}`, {
    headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
  });
  let didAutoJoin = false;
  if (gm.status === 429) return fail(env, "busy", [clear], "gm_429");
  if (!gm.ok) {
    const joinPayload = JSON.stringify({ access_token: tok });
    const joinHeaders = { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "Content-Type": "application/json" };
    let jr = await fetchDiscordRetry(`${DISCORD}/guilds/${env.GUILD_ID}/members/${uid}`, {
      method: "PUT",
      headers: joinHeaders,
      body: joinPayload,
    });
    if (jr.status === 404) {
      await sleep(500);
      jr = await fetchDiscordRetry(`${DISCORD}/guilds/${env.GUILD_ID}/members/${uid}`, {
        method: "PUT",
        headers: joinHeaders,
        body: joinPayload,
      });
    }
    if (jr.status === 429) return fail(env, "busy", [clear], "join_429");
    if (jr.status !== 201 && jr.status !== 204) {
      const jerr = await jr.json().catch(() => null);
      const jcode = `join_${jr.status}${jerr && jerr.code ? "_" + jerr.code : ""}`;
      console.error("[verify_fail]", jcode, "uid=" + uid);
      if (jerr && jerr.code === 30001) return fail(env, "servers", [clear], jcode);
      if (jerr && jerr.code === 40002) return fail(env, "unverified", [clear], jcode);
      if (jerr && jerr.code === 10013) return fail(env, "manual", [clear], jcode);
      if (jr.status === 403 || (jerr && jerr.code === 40007)) return fail(env, "banned", [clear], jcode);
      return fail(env, "bad", [clear], jcode);
    }
    if (jr.status === 201) didAutoJoin = true;
  }

  const existedUser = await env.DB.prepare("SELECT 1 AS ok FROM users WHERE discord_id = ?").bind(uid).first().catch(() => null);
  const now = Date.now();
  const encTok = rtok ? await encryptTok(env, rtok) : null;
  const userStmt = env.DB.prepare(
    "INSERT INTO users (discord_id, username, avatar, created_at, last_seen, refresh_tok, left_at) VALUES (?, ?, ?, ?, ?, ?, NULL) " +
      "ON CONFLICT(discord_id) DO UPDATE SET username = excluded.username, avatar = excluded.avatar, last_seen = excluded.last_seen, " +
      "refresh_tok = COALESCE(excluded.refresh_tok, users.refresh_tok), left_at = NULL"
  ).bind(uid, user.username || "", user.avatar || null, now, now, encTok);
  const devStmt = !isWeb
    ? env.DB.prepare(
        "INSERT INTO devices (hwid, discord_id, linked_at, last_seen) VALUES (?, ?, ?, ?) " +
          "ON CONFLICT(hwid) DO UPDATE SET discord_id = excluded.discord_id, linked_at = CASE WHEN devices.discord_id = excluded.discord_id THEN devices.linked_at ELSE excluded.linked_at END, last_seen = excluded.last_seen"
      ).bind(st.hwid, uid, now, now)
    : null;
  try {
    await env.DB.batch(devStmt ? [userStmt, devStmt] : [userStmt]);
  } catch {
    await env.DB.prepare(
      "INSERT INTO users (discord_id, username, avatar, created_at, last_seen) VALUES (?, ?, ?, ?, ?) " +
        "ON CONFLICT(discord_id) DO UPDATE SET username = excluded.username, avatar = excluded.avatar, last_seen = excluded.last_seen"
    ).bind(uid, user.username || "", user.avatar || null, now, now).run();
    if (devStmt) await devStmt.run();
  }
  try {
    if (typeof caches !== "undefined" && caches.default) {
      await caches.default.put(
        memberCacheReq(uid),
        new Response("1", { headers: { "Cache-Control": `public, max-age=${STATUS_CACHE_TTL}` } })
      );
    }
  } catch {}
  if (!existedUser) await bumpVerifyMetric(env, "new_users");
  if (didAutoJoin) await bumpVerifyMetric(env, "auto_joined");

  const age = 30 * 24 * 60 * 60;
  const ses = await sign(env, { discordId: uid, exp: now + age * 1000 });
  const page = st.mode === "dash" ? "dashboard" : (st.mode === "cloud-configs" || st.mode === "config") ? "config" : st.mode;
  const dest = isWeb ? `${env.SITE_ORIGIN}/${page}` : `${env.SITE_ORIGIN}/verified`;
  return go(dest, [cookie("mv_session", ses, age), cookie("mv_in", "1", age, false), clear]);
}

async function status(req, env, url, ctx) {
  const hwid = url.searchParams.get("hwid") || "";
  if (!HWID_RE.test(hwid)) return json({ verified: false });
  const dev = await env.DB.prepare("SELECT discord_id, last_seen FROM devices WHERE hwid = ?").bind(hwid).first();
  if (!dev) return json({ verified: false });

  const uid = String(dev.discord_id);
  const now = Date.now();
  let memberOk = false;
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const hit = await caches.default.match(memberCacheReq(uid));
      if (hit) memberOk = true;
    }
  } catch {}

  if (!memberOk) {
    try {
      const r = await fetchDiscordRetry(`${DISCORD}/guilds/${env.GUILD_ID}/members/${uid}`, {
        headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
      });
      if (r.status === 404) {
        const hadLeft = await env.DB.prepare("SELECT left_at FROM users WHERE discord_id = ?").bind(uid).first().catch(() => null);
        await env.DB.batch([
          env.DB.prepare("DELETE FROM devices WHERE discord_id = ?").bind(uid),
          env.DB.prepare("UPDATE users SET left_at = COALESCE(left_at, ?) WHERE discord_id = ?").bind(now, uid),
        ]).catch(() => {});
        if (!hadLeft || !hadLeft.left_at) await bumpVerifyMetric(env, "left_detected");
        return json({ verified: false, left: true });
      }
      if (r.ok && typeof caches !== "undefined" && caches.default) {
        await caches.default.put(
          memberCacheReq(uid),
          new Response("1", { headers: { "Cache-Control": `public, max-age=${STATUS_CACHE_TTL}` } })
        ).catch(() => {});
      }
    } catch {
      return json({ verified: true });
    }
  }

  if (now - (Number(dev.last_seen) || 0) > LAST_SEEN_STALE_MS) {
    const touch = env.DB.batch([
      env.DB.prepare("UPDATE devices SET last_seen = ? WHERE hwid = ?").bind(now, hwid),
      env.DB.prepare("UPDATE users SET left_at = NULL WHERE discord_id = ? AND left_at IS NOT NULL").bind(uid),
    ]).catch(() => {});
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(touch);
    else await touch;
  }
  return json({ verified: true });
}

async function fetchStats(env, path, timeoutMs = 7000) {
  const base = (env.STATS_API_URL || "").trim().replace(/\/+$/, "");
  if (!base) return null;
  try {
    const headers = {};
    const key = (env.STATS_API_KEY || "").trim();
    if (key) headers["X-Stats-Key"] = key;
    const r = await fetch(base + path, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

async function getLbUpstream(env, sort) {
  const cacheKey = new Request(`https://api.moondiety.com/_cache/stats-lb-10k/${sort}`);
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const hit = await caches.default.match(cacheKey);
      if (hit) return await hit.json();
    }
  } catch {}
  let raw = await fetchStats(env, `/stats/leaderboard?sort=${sort}&limit=${LB_LIMIT}`, 20000);
  if (!raw || !Array.isArray(raw.entries)) {
    raw = await fetchStats(env, `/stats/leaderboard?sort=${sort}&limit=1000`, 15000);
  }
  if (!raw || !Array.isArray(raw.entries)) return null;
  try {
    if (typeof caches !== "undefined" && caches.default) {
      await caches.default.put(
        cacheKey,
        new Response(JSON.stringify(raw), {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=1800" },
        })
      );
    }
  } catch {}
  return raw;
}

async function me(req, env) {
  const ses = await getSession(req, env);
  if (!ses) return json({ error: "login" }, 401);
  const uid = ses.discordId;
  let user;
  try {
    user = await env.DB.prepare("SELECT discord_id, username, avatar, created_at, hide_lb FROM users WHERE discord_id = ?").bind(uid).first();
  } catch {
    user = await env.DB.prepare("SELECT discord_id, username, avatar, created_at FROM users WHERE discord_id = ?").bind(uid).first();
  }
  if (!user) return json({ error: "login" }, 401);
  const { results } = await env.DB.prepare("SELECT hwid, linked_at, last_seen FROM devices WHERE discord_id = ? ORDER BY linked_at").bind(uid).all();
  const list = results || [];
  const hideLb = Boolean(user.hide_lb);
  let stats = null;
  let statsReady = false;
  if (env.STATS_API_URL) {
    if (!list.length) {
      statsReady = true;
      stats = { playtimeSec: 0, gamesPlayed: 0, runs: 0, streakDays: 0, topGame: "" };
    } else {
      const hwids = list.map((d) => d.hwid).filter(Boolean);
      if (hwids.length) {
        const st = await fetchStats(env, "/stats/user?hwids=" + encodeURIComponent(hwids.join(",")));
        if (st && typeof st.playtimeSec === "number") {
          statsReady = true;
          stats = st;
        }
      }
    }
  }
  const res = json({
    discordId: uid,
    username: user.username,
    avatar: user.avatar ? `https://cdn.discordapp.com/avatars/${uid}/${user.avatar}.png` : null,
    createdAt: user.created_at,
    max: MAX_DEVICES,
    hideLeaderboard: hideLb,
    statsReady,
    stats: stats || null,
    devices: list.map((d) => ({ hwid: d.hwid, linkedAt: d.linked_at, lastSeen: d.last_seen })),
  });
  if (!getCookie(req, "mv_in")) {
    res.headers.append("Set-Cookie", cookie("mv_in", "1", 30 * 24 * 60 * 60, false));
  }
  return res;
}

async function getVerifiedUsersCount(env) {
  const cacheKey = new Request("https://api.moondiety.com/_cache/users-count");
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const hit = await caches.default.match(cacheKey);
      if (hit) {
        const parsed = await hit.json();
        if (parsed && typeof parsed.n === "number") return parsed.n;
      }
    }
  } catch {}
  let countRow = null;
  try {
    countRow = await env.DB.prepare("SELECT v AS n FROM meta WHERE k = 'users_count'").first();
  } catch {}
  if (!countRow || typeof countRow.n !== "number") {
    countRow = await env.DB.prepare("SELECT COUNT(*) AS n FROM users").first();
  }
  const n = countRow && typeof countRow.n === "number" ? countRow.n : 0;
  try {
    if (typeof caches !== "undefined" && caches.default) {
      await caches.default.put(
        cacheKey,
        new Response(JSON.stringify({ n }), {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=900" },
        })
      );
    }
  } catch {}
  return n;
}

async function getLeaderboardData(env, sort) {
  const cacheKey = new Request(`https://api.moondiety.com/_cache/lb-v3/${sort}`);
  const staleKey = new Request(`https://api.moondiety.com/_cache/lb-v3-stale/${sort}`);
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const hit = await caches.default.match(cacheKey);
      if (hit) return await hit.json();
    }
  } catch {}

  const verifiedUsers = await getVerifiedUsersCount(env);
  const baseGlobal = { verifiedUsers, totalPlaytimeSec: 0, totalRuns: 0, gamesTracked: 0 };
  if (!env.STATS_API_URL) return { ready: false, sort, entries: [], ranked: [], global: baseGlobal };
  const raw = await getLbUpstream(env, sort);
  if (!raw) {
    try {
      if (typeof caches !== "undefined" && caches.default) {
        const stale = await caches.default.match(staleKey);
        if (stale) return await stale.json();
      }
    } catch {}
    return { ready: false, sort, entries: [], ranked: [], global: baseGlobal };
  }

  const statsMap = new Map();
  const hwids = [];
  for (const e of raw.entries) {
    if (!e || typeof e.hwid !== "string" || !HWID_RE.test(e.hwid) || statsMap.has(e.hwid)) continue;
    statsMap.set(e.hwid, e);
    hwids.push(e.hwid);
  }
  if (!hwids.length) {
    const emptyData = { ready: true, sort, entries: [], ranked: [], global: baseGlobal };
    try {
      if (typeof caches !== "undefined" && caches.default) {
        await caches.default.put(
          cacheKey,
          new Response(JSON.stringify(emptyData), {
            headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" },
          })
        );
      }
    } catch {}
    return emptyData;
  }

  const rows = [];
  const chunks = [];
  for (let i = 0; i < hwids.length; i += 95) chunks.push(hwids.slice(i, i + 95));
  for (let b = 0; b < chunks.length; b += 8) {
    const batch = chunks.slice(b, b + 8);
    const settled = await Promise.all(
      batch.map(async (chunk) => {
        const ph = chunk.map(() => "?").join(",");
        try {
          const res = await env.DB.prepare(
            `SELECT d.hwid, d.discord_id, u.username, u.avatar, u.hide_lb FROM devices d JOIN users u ON u.discord_id = d.discord_id WHERE d.hwid IN (${ph})`
          ).bind(...chunk).all();
          return res && Array.isArray(res.results) ? res.results : [];
        } catch {
          const res = await env.DB.prepare(
            `SELECT d.hwid, d.discord_id, u.username, u.avatar FROM devices d JOIN users u ON u.discord_id = d.discord_id WHERE d.hwid IN (${ph})`
          ).bind(...chunk).all().catch(() => null);
          return res && Array.isArray(res.results) ? res.results : [];
        }
      })
    );
    for (const part of settled) rows.push(...part);
  }

  const byUser = new Map();
  for (const row of rows) {
    if (row.hide_lb) continue;
    const e = statsMap.get(row.hwid);
    if (!e) continue;
    let rec = byUser.get(row.discord_id);
    if (!rec) {
      rec = {
        discordId: row.discord_id,
        username: row.username || "Discord user",
        avatar: row.avatar ? `https://cdn.discordapp.com/avatars/${row.discord_id}/${row.avatar}.png` : null,
        playtimeSec: 0,
        gamesPlayed: 0,
        runs: 0,
        streakDays: 0,
        topGame: "",
        _topScore: -1,
      };
      byUser.set(row.discord_id, rec);
    }
    const pt = Math.max(0, Number(e.playtimeSec) || 0);
    rec.playtimeSec += pt;
    rec.runs += Math.max(0, Number(e.runs) || 0);
    rec.gamesPlayed = Math.max(rec.gamesPlayed, Math.max(0, Number(e.gamesPlayed) || 0));
    rec.streakDays = Math.max(rec.streakDays, Math.max(0, Number(e.streakDays) || 0));
    if (e.topGame && pt >= rec._topScore) {
      rec.topGame = String(e.topGame);
      rec._topScore = pt;
    }
  }

  const field = SORT_FIELD[sort];
  const list = [...byUser.values()].sort((a, b) => (b[field] - a[field]) || (b.playtimeSec - a.playtimeSec));
  const entries = list.slice(0, 100).map((x, idx) => ({
    rank: idx + 1,
    discordId: x.discordId,
    username: x.username,
    avatar: x.avatar,
    playtimeSec: x.playtimeSec,
    gamesPlayed: x.gamesPlayed,
    runs: x.runs,
    streakDays: x.streakDays,
    topGame: x.topGame,
  }));
  const ranked = list.slice(0, LB_LIMIT).map((x, idx) => ({
    rank: idx + 1,
    discordId: x.discordId,
    playtimeSec: x.playtimeSec,
    gamesPlayed: x.gamesPlayed,
    runs: x.runs,
    streakDays: x.streakDays,
    topGame: x.topGame,
  }));

  const ug = raw.global && typeof raw.global === "object" ? raw.global : null;
  const globalStats = {
    verifiedUsers,
    totalPlaytimeSec: ug && typeof ug.totalPlaytimeSec === "number" ? ug.totalPlaytimeSec : ranked.reduce((a, x) => a + x.playtimeSec, 0),
    totalRuns: ug && typeof ug.totalRuns === "number" ? ug.totalRuns : ranked.reduce((a, x) => a + x.runs, 0),
    gamesTracked: ug && typeof ug.gamesTracked === "number" ? ug.gamesTracked : 0,
  };

  const result = { ready: true, sort, entries, ranked, global: globalStats };
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const body = JSON.stringify(result);
      await caches.default.put(
        cacheKey,
        new Response(body, {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=1800" },
        })
      );
      await caches.default.put(
        staleKey,
        new Response(body, {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" },
        })
      );
    }
  } catch {}
  return result;
}

async function leaderboard(req, env, url) {
  const q = url.searchParams.get("sort") || "playtime";
  const sort = STATS_SORTS.has(q) ? q : "playtime";
  const isPub = url.searchParams.get("pub") === "1";

  const [data, ses] = await Promise.all([
    getLeaderboardData(env, sort),
    isPub ? Promise.resolve(null) : getSession(req, env),
  ]);
  let meUser = null;
  if (ses) {
    const ur = await env.DB.prepare("SELECT discord_id, username, avatar FROM users WHERE discord_id = ?").bind(ses.discordId).first();
    if (ur) {
      meUser = {
        discordId: ur.discord_id,
        username: ur.username || "Discord user",
        avatar: ur.avatar ? `https://cdn.discordapp.com/avatars/${ur.discord_id}/${ur.avatar}.png` : null,
      };
    }
  }

  const meHit = meUser && Array.isArray(data.ranked) ? data.ranked.find((x) => x.discordId === meUser.discordId) || null : null;
  const meRow = meHit ? { ...meHit, username: meUser.username, avatar: meUser.avatar } : null;
  const cc = isPub && data.ready ? "public, max-age=1800" : "no-store";
  return json({ ready: data.ready, sort: data.sort, entries: data.entries, me: meRow, user: meUser, global: data.global }, 200, cc);
}

async function privacy(req, env) {
  const ses = await getSession(req, env);
  if (!ses) return json({ error: "login" }, 401);
  const body = await req.json().catch(() => null);
  const hide = Boolean(body && body.hideLeaderboard);
  try {
    await env.DB.prepare("UPDATE users SET hide_lb = ? WHERE discord_id = ?").bind(hide ? 1 : 0, ses.discordId).run();
    try {
      if (typeof caches !== "undefined" && caches.default) {
        await Promise.all(
          [...STATS_SORTS].flatMap((s) => [
            caches.default.delete(new Request(`https://api.moondiety.com/_cache/lb-v3/${s}`)),
            caches.default.delete(new Request(`https://api.moondiety.com/_cache/lb-v3-stale/${s}`)),
          ])
        );
      }
    } catch {}
    return json({ ok: true, hideLeaderboard: hide });
  } catch {
    return json({ error: "soon" }, 503);
  }
}

async function unlink(req, env) {
  const ses = await getSession(req, env);
  if (!ses) return json({ error: "login" }, 401);
  const body = await req.json().catch(() => null);
  const hwid = body && body.hwid;
  if (typeof hwid !== "string" || !HWID_RE.test(hwid)) return json({ error: "bad" }, 400);
  await env.DB.prepare("DELETE FROM devices WHERE hwid = ? AND discord_id = ?").bind(hwid, ses.discordId).run();
  return json({ ok: true });
}

function logout() {
  const res = json({ ok: true });
  res.headers.append("Set-Cookie", cookie("mv_session", "", 0));
  res.headers.append("Set-Cookie", cookie("mv_in", "", 0, false));
  return res;
}

async function botUser(req, env, url) {
  if (!env.STATS_API_KEY || req.headers.get("X-Stats-Key") !== env.STATS_API_KEY) {
    return json({ error: "unauthorized" }, 401);
  }
  const uid = (url.searchParams.get("discordId") || "").trim();
  if (!/^\d{15,22}$/.test(uid)) return json({ error: "bad" }, 400);
  const user = await env.DB.prepare("SELECT discord_id, username, avatar, created_at FROM users WHERE discord_id = ?").bind(uid).first();
  if (!user) {
    return json({ verified: false, linkedAccount: false, discordId: uid, username: null, avatar: null, devices: 0, hwids: [], stats: null });
  }
  const { results } = await env.DB.prepare("SELECT hwid FROM devices WHERE discord_id = ? ORDER BY linked_at").bind(uid).all();
  const hwids = (results || []).map((d) => d.hwid).filter(Boolean);
  let stats = null;
  let rank = null;
  let totalRanked = 0;
  if (env.STATS_API_URL) {
    if (!hwids.length) {
      stats = { playtimeSec: 0, gamesPlayed: 0, runs: 0, streakDays: 0, topGame: "" };
    } else {
      const [st, lb] = await Promise.all([
        fetchStats(env, "/stats/user?hwids=" + encodeURIComponent(hwids.join(","))),
        getLeaderboardData(env, "playtime").catch(() => null),
      ]);
      stats = st;
      if (lb && Array.isArray(lb.ranked)) {
        totalRanked = lb.ranked.length;
        const hit = lb.ranked.find((x) => String(x.discordId) === uid);
        if (hit) rank = hit.rank;
      }
    }
  }
  return json({
    verified: hwids.length > 0,
    linkedAccount: true,
    discordId: user.discord_id,
    username: user.username || "",
    avatar: user.avatar ? `https://cdn.discordapp.com/avatars/${uid}/${user.avatar}.png` : null,
    createdAt: user.created_at,
    devices: hwids.length,
    hwids,
    rank,
    totalRanked,
    stats,
  });
}

async function route(req, env, ctx) {
  const url = new URL(req.url);
  const { pathname: path } = url;
  if (path === "/api/configs" || path.startsWith("/api/configs/")) return cloudConfigs(req, env, url, getSession, json, ctx);
  if (path === "/api/feedback") return handleFeedback(req, env, json);
  if (path === "/api/status") return handleStatus(req, env, url, json);
  if (path === "/api/prefs") return handlePrefs(req, env, url, json);
  if (path === "/changelogs" || path.startsWith("/changelogs/") || path === "/api/changelogs" || path.startsWith("/api/changelogs/")) {
    return handleChangelogs(req, env, url, json);
  }
  if (path === "/api/discord/interactions") {
    return handleDiscordInteractions(req, env, ctx, { fetchStats, getLeaderboardData, json });
  }
  if (path === "/api/discord/register") {
    return registerDiscordCommands(req, env, { json });
  }
  const get = req.method === "GET";
  const post = req.method === "POST";
  if (get && path === "/auth/login") return login(req, env, url);
  if (get && path === "/auth/callback") return callback(req, env, url);
  if (get && path === "/api/device/status") return status(req, env, url, ctx);
  if (get && path === "/api/me") return me(req, env);
  if (get && path === "/api/leaderboard") return leaderboard(req, env, url);
  if (get && path === "/api/bot/user") return botUser(req, env, url);
  if (post && path === "/api/privacy") return privacy(req, env);
  if (post && path === "/api/devices/unlink") return unlink(req, env);
  if (post && path === "/auth/logout") return logout();
  return json({ error: "not found" }, 404);
}

async function pullLeavers(env) {
  if (env.AUTO_REJOIN === "0") return false;
  const days = Math.max(1, Number(env.REJOIN_DAYS) || 7);
  const cutoff = Date.now() - days * 86400 * 1000;
  const delayMs = env.PULL_DELAY_MS !== undefined ? Number(env.PULL_DELAY_MS) : 1500;
  let hit429 = false;
  let rows;
  try {
    const res = await env.DB.prepare(
      "SELECT discord_id, refresh_tok FROM users WHERE left_at IS NOT NULL AND left_at <= ? AND refresh_tok IS NOT NULL ORDER BY left_at ASC LIMIT ?"
    ).bind(cutoff, PULL_BATCH).all();
    rows = res && res.results ? res.results : [];
  } catch {
    return false;
  }
  for (let i = 0; i < rows.length; i++) {
    if (i > 0) await sleep(delayMs);
    const { discord_id: uid, refresh_tok: encTok } = rows[i];
    try {
      const mr = await fetch(`${DISCORD}/guilds/${env.GUILD_ID}/members/${uid}`, {
        headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
      });
      if (mr.status === 429) {
        hit429 = true;
        break;
      }
      if (mr.ok) {
        await env.DB.prepare("UPDATE users SET left_at = NULL WHERE discord_id = ?").bind(uid).run();
        continue;
      }
      if (mr.status !== 404) break;

      const rtok = await decryptTok(env, encTok);
      if (!rtok) {
        await env.DB.prepare("UPDATE users SET refresh_tok = NULL, left_at = NULL WHERE discord_id = ?").bind(uid).run();
        continue;
      }

      const tr = await fetch(`${DISCORD}/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: env.DISCORD_CLIENT_ID,
          client_secret: env.DISCORD_CLIENT_SECRET,
          grant_type: "refresh_token",
          refresh_token: rtok,
        }),
      });
      if (tr.status === 429) {
        hit429 = true;
        break;
      }
      if (tr.status === 400 || tr.status === 401) {
        await env.DB.prepare("UPDATE users SET refresh_tok = NULL, left_at = NULL WHERE discord_id = ?").bind(uid).run();
        await bumpVerifyMetric(env, "pull_failed");
        continue;
      }
      if (!tr.ok) break;

      const tdata = await tr.json();
      const nextEnc = tdata.refresh_token ? await encryptTok(env, tdata.refresh_token) : null;
      if (nextEnc) {
        await env.DB.prepare("UPDATE users SET refresh_tok = ? WHERE discord_id = ?").bind(nextEnc, uid).run();
      }
      if (!tdata.access_token) continue;

      const jr = await fetch(`${DISCORD}/guilds/${env.GUILD_ID}/members/${uid}`, {
        method: "PUT",
        headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ access_token: tdata.access_token }),
      });
      if (jr.status === 429) {
        hit429 = true;
        break;
      }
      if (jr.status === 201 || jr.status === 204) {
        await env.DB.prepare("UPDATE users SET left_at = NULL, last_seen = ? WHERE discord_id = ?").bind(Date.now(), uid).run();
        if (jr.status === 201) await bumpVerifyMetric(env, "pulled_back");
      } else if (jr.status === 400 || jr.status === 403) {
        await env.DB.prepare("UPDATE users SET left_at = NULL WHERE discord_id = ?").bind(uid).run();
        await bumpVerifyMetric(env, "pull_failed");
      }
    } catch {}
  }
  return hit429;
}

async function sweepLeavers(env) {
  if (env.AUTO_REJOIN === "0") return;
  let cursor = "";
  try {
    const cr = await env.DB.prepare("SELECT v FROM kv WHERE k = 'sweep_cursor'").first();
    if (cr && typeof cr.v === "string") cursor = cr.v;
  } catch {
    return;
  }

  let rows;
  try {
    const res = await env.DB.prepare(
      "SELECT discord_id, (refresh_tok IS NOT NULL AND left_at IS NULL) AS can_check FROM users WHERE discord_id > ? ORDER BY discord_id ASC LIMIT ?"
    ).bind(cursor, SWEEP_BATCH).all();
    rows = res && res.results ? res.results : [];
  } catch {
    return;
  }

  if (!rows.length) {
    if (cursor) {
      await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('sweep_cursor', '')").run().catch(() => {});
    }
    return;
  }

  const now = Date.now();
  let lastChecked = cursor;
  let interrupted = false;
  let checkedCount = 0;
  for (let i = 0; i < rows.length; i++) {
    const uid = rows[i].discord_id;
    if (!rows[i].can_check) {
      lastChecked = uid;
      continue;
    }
    if (checkedCount > 0) await sleep(SWEEP_DELAY_MS);
    checkedCount++;
    try {
      const mr = await fetch(`${DISCORD}/guilds/${env.GUILD_ID}/members/${uid}`, {
        headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
      });
      if (mr.status === 429) {
        interrupted = true;
        break;
      }
      if (mr.status === 404) {
        await env.DB.prepare("UPDATE users SET left_at = COALESCE(left_at, ?) WHERE discord_id = ?").bind(now, uid).run();
        await bumpVerifyMetric(env, "left_detected");
        lastChecked = uid;
        continue;
      }
      if (!mr.ok) {
        interrupted = true;
        break;
      }
      lastChecked = uid;
    } catch {
      interrupted = true;
      break;
    }
  }

  const nextCursor = !interrupted && rows.length < SWEEP_BATCH ? "" : lastChecked;
  if (nextCursor !== cursor) {
    await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('sweep_cursor', ?)").bind(nextCursor).run().catch(() => {});
  }
}

export default {
  async fetch(req, env, ctx) {
    if (req.method === "OPTIONS") return cors(req, env, new Response(null, { status: 204 }));
    let res;
    try {
      res = await route(req, env, ctx);
    } catch {
      res = json({ error: "server" }, 500);
    }
    return cors(req, env, res);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      const hit429 = await pullLeavers(env);
      if (!hit429) await sweepLeavers(env);
    })());
    ctx.waitUntil(syncChangelogs(env).catch(() => {}));
  },
};
