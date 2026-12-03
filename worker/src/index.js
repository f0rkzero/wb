const HWID_RE = /^[A-Za-z0-9:_-]{8,200}$/;
const MAX_DEVICES = 8;
const DISCORD = "https://discord.com/api/v10";
const enc = new TextEncoder();

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function hmacKey(env) {
  return crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function sign(env, data) {
  const body = b64(enc.encode(JSON.stringify(data)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(body));
  return body + "." + b64(sig);
}

async function unsign(env, tok) {
  if (!tok) return null;
  const [body, sig] = tok.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(env), unb64(sig), enc.encode(body));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(unb64(body)));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function getCookie(req, name) {
  const raw = req.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

function cookie(name, val, age) {
  return `${name}=${val}; Max-Age=${age}; Path=/; Domain=.moondiety.com; HttpOnly; Secure; SameSite=Lax`;
}

function cors(req, env, res) {
  const origin = req.headers.get("Origin");
  if (origin !== "https://moondiety.com" && !(env.DEV && origin === "http://localhost:8080")) return res;
  res.headers.set("Access-Control-Allow-Origin", origin);
  res.headers.set("Access-Control-Allow-Credentials", "true");
  res.headers.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type");
  res.headers.append("Vary", "Origin");
  return res;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function go(url, cookies = []) {
  const res = new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store" } });
  for (const c of cookies) res.headers.append("Set-Cookie", c);
  return res;
}

const fail = (env, why, cookies) => go(`${env.SITE_ORIGIN}/verified?error=${why}`, cookies);

function rand() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return b64(a);
}

async function getSession(req, env) {
  const ses = await unsign(env, getCookie(req, "mv_session"));
  return ses && ses.discordId ? ses : null;
}

async function login(req, env, url) {
  const next = url.searchParams.get("next") || "";
  const hwid = url.searchParams.get("hwid") || "";
  let payload;
  if (next === "dashboard") {
    payload = { mode: "dash" };
  } else {
    if (!HWID_RE.test(hwid)) return fail(env, "bad");
    payload = { hwid };
  }
  const state = rand();
  const tok = await sign(env, { state, ...payload, exp: Date.now() + 10 * 60 * 1000 });
  const q = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    redirect_uri: `${env.API_ORIGIN}/auth/callback`,
    response_type: "code",
    scope: "identify guilds.join",
    state,
  });
  return go(`https://discord.com/oauth2/authorize?${q}`, [cookie("mv_state", tok, 600)]);
}

async function callback(req, env, url) {
  const clear = cookie("mv_state", "", 0);
  const st = await unsign(env, getCookie(req, "mv_state"));
  const state = url.searchParams.get("state");
  const isDash = st && st.mode === "dash";
  if (!st || !state || st.state !== state || (!isDash && !HWID_RE.test(st.hwid || ""))) return fail(env, "bad", [clear]);
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error") || !code) return fail(env, "denied", [clear]);

  const tr = await fetch(`${DISCORD}/oauth2/token`, {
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
  if (tr.status === 429) return fail(env, "busy", [clear]);
  if (!tr.ok) return fail(env, "bad", [clear]);
  const { access_token: tok } = await tr.json();

  const mr = await fetch(`${DISCORD}/users/@me`, { headers: { Authorization: `Bearer ${tok}` } });
  if (mr.status === 429) return fail(env, "busy", [clear]);
  if (!mr.ok) return fail(env, "bad", [clear]);
  const user = await mr.json();
  const uid = user.id;

  if (!isDash) {
    const have = await env.DB.prepare("SELECT discord_id FROM devices WHERE hwid = ?").bind(st.hwid).first();
    if (!have || have.discord_id !== uid) {
      const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM devices WHERE discord_id = ?").bind(uid).first();
      if (row && row.n >= MAX_DEVICES) return fail(env, "full", [clear]);
    }
  }

  const jr = await fetch(`${DISCORD}/guilds/${env.GUILD_ID}/members/${uid}`, {
    method: "PUT",
    headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ access_token: tok }),
  });
  if (jr.status === 429) return fail(env, "busy", [clear]);
  if (jr.status !== 201 && jr.status !== 204) return fail(env, "bad", [clear]);

  const now = Date.now();
  const stmts = [
    env.DB.prepare(
      "INSERT INTO users (discord_id, username, avatar, created_at, last_seen) VALUES (?, ?, ?, ?, ?) " +
        "ON CONFLICT(discord_id) DO UPDATE SET username = excluded.username, avatar = excluded.avatar, last_seen = excluded.last_seen"
    ).bind(uid, user.username || "", user.avatar || null, now, now),
  ];
  if (!isDash) {
    stmts.push(
      env.DB.prepare(
        "INSERT INTO devices (hwid, discord_id, linked_at, last_seen) VALUES (?, ?, ?, ?) " +
          "ON CONFLICT(hwid) DO UPDATE SET discord_id = excluded.discord_id, linked_at = CASE WHEN devices.discord_id = excluded.discord_id THEN devices.linked_at ELSE excluded.linked_at END, last_seen = excluded.last_seen"
      ).bind(st.hwid, uid, now, now)
    );
  }
  await env.DB.batch(stmts);

  const age = 30 * 24 * 60 * 60;
  const ses = await sign(env, { discordId: uid, exp: now + age * 1000 });
  const dest = isDash ? `${env.SITE_ORIGIN}/dashboard` : `${env.SITE_ORIGIN}/verified`;
  return go(dest, [cookie("mv_session", ses, age), clear]);
}

async function status(req, env, url) {
  const hwid = url.searchParams.get("hwid") || "";
  if (!HWID_RE.test(hwid)) return json({ verified: false });
  const dev = await env.DB.prepare("SELECT discord_id FROM devices WHERE hwid = ?").bind(hwid).first();
  if (!dev) return json({ verified: false });
  try {
    const r = await fetch(`${DISCORD}/guilds/${env.GUILD_ID}/members/${dev.discord_id}`, {
      headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
    });
    if (r.status === 404) {
      await env.DB.prepare("DELETE FROM devices WHERE discord_id = ?").bind(dev.discord_id).run();
      return json({ verified: false, left: true });
    }
  } catch {
    return json({ verified: true });
  }
  await env.DB.prepare("UPDATE devices SET last_seen = ? WHERE hwid = ?").bind(Date.now(), hwid).run();
  return json({ verified: true });
}

async function me(req, env) {
  const ses = await getSession(req, env);
  if (!ses) return json({ error: "login" }, 401);
  const uid = ses.discordId;
  const user = await env.DB.prepare("SELECT discord_id, username, avatar, created_at FROM users WHERE discord_id = ?").bind(uid).first();
  if (!user) return json({ error: "login" }, 401);
  const { results } = await env.DB.prepare("SELECT hwid, linked_at, last_seen FROM devices WHERE discord_id = ? ORDER BY linked_at").bind(uid).all();
  return json({
    discordId: uid,
    username: user.username,
    avatar: user.avatar ? `https://cdn.discordapp.com/avatars/${uid}/${user.avatar}.png` : null,
    createdAt: user.created_at,
    max: MAX_DEVICES,
    devices: (results || []).map((d) => ({ hwid: d.hwid, linkedAt: d.linked_at, lastSeen: d.last_seen })),
  });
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
  return res;
}

async function route(req, env) {
  const url = new URL(req.url);
  const { pathname: path } = url;
  const get = req.method === "GET";
  const post = req.method === "POST";
  if (get && path === "/auth/login") return login(req, env, url);
  if (get && path === "/auth/callback") return callback(req, env, url);
  if (get && path === "/api/device/status") return status(req, env, url);
  if (get && path === "/api/me") return me(req, env);
  if (post && path === "/api/devices/unlink") return unlink(req, env);
  if (post && path === "/auth/logout") return logout();
  return json({ error: "not found" }, 404);
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return cors(req, env, new Response(null, { status: 204 }));
    let res;
    try {
      res = await route(req, env);
    } catch {
      res = json({ error: "server" }, 500);
    }
    return cors(req, env, res);
  },
};
