import { matchGame } from "./changelogs.js";
import { setBanner, clearBanner } from "./community.js";

const DISCORD = "https://discord.com/api/v10";
const COLOR_BRAND = 0xeb1e55;
const COLOR_MUTED = 0x52525b;
const MAX_DEVICES = 8;
const enc = new TextEncoder();

export const SLASH_COMMANDS = [
  {
    name: "rank",
    description: "Check Moondiety leaderboard rank and stats",
    options: [
      {
        name: "user",
        description: "Discord user to check (defaults to you)",
        type: 6,
        required: false,
      },
    ],
  },
  {
    name: "stats",
    description: "View detailed Moondiety playtime, runs, streak, and top game",
    options: [
      {
        name: "user",
        description: "Discord user to check (defaults to you)",
        type: 6,
        required: false,
      },
    ],
  },
  {
    name: "changelog",
    description: "See the latest Moondiety script updates",
    options: [
      {
        name: "game",
        description: "Game name or short tag (e.g. mm2, blox fruits, dead rails)",
        type: 3,
        required: false,
      },
    ],
  },
  {
    name: "banner",
    description: "Owner only: set or clear the live in-game news bar",
    default_member_permissions: "8",
    options: [
      {
        name: "text",
        description: "Banner message shown inside the UI (max 120 chars)",
        type: 3,
        required: false,
      },
      {
        name: "kind",
        description: "Banner style",
        type: 3,
        required: false,
        choices: [
          { name: "Info (accent)", value: "info" },
          { name: "Good (green)", value: "good" },
          { name: "Warning (amber)", value: "warn" },
        ],
      },
      {
        name: "game",
        description: "Optional game name/tag (leave empty for ALL games)",
        type: 3,
        required: false,
      },
      {
        name: "hours",
        description: "How many hours to show it (default 6, max 168)",
        type: 10,
        required: false,
      },
      {
        name: "clear",
        description: "Set true to clear the banner right now",
        type: 5,
        required: false,
      },
    ],
  },
];

function hexToBytes(hex) {
  if (typeof hex !== "string" || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function verifyDiscordSig(publicKeyHex, signatureHex, timestamp, rawBody) {
  const pubBytes = hexToBytes(publicKeyHex);
  const sigBytes = hexToBytes(signatureHex);
  if (!pubBytes || !sigBytes || pubBytes.length !== 32 || sigBytes.length !== 64 || !timestamp) return false;
  const msg = enc.encode(timestamp + rawBody);

  for (const algo of [{ name: "Ed25519" }, { name: "NODE-ED25519", namedCurve: "NODE-ED25519" }]) {
    try {
      const key = await crypto.subtle.importKey("raw", pubBytes, algo, false, ["verify"]);
      return await crypto.subtle.verify(algo.name, key, sigBytes, msg);
    } catch {}
  }
  return false;
}

function fmtNum(n) {
  return Math.max(0, Math.floor(Number(n) || 0)).toLocaleString("en-US");
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h >= 100) return `${h.toLocaleString("en-US")}h`;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  return `${m}m`;
}

function fmtVer(raw) {
  const t = String(raw || "").replace(/^[vV]/, "");
  if (t.includes(".")) return `v${t}`;
  const n = parseInt(t, 10);
  if (!Number.isFinite(n) || n < 1) return "v2.1";
  return `v${((20 + n) / 10).toFixed(1)}`;
}

function avatarUrl(uid, hash) {
  if (hash) return `https://cdn.discordapp.com/avatars/${uid}/${hash}.png?size=128`;
  try {
    const idx = Number((BigInt(String(uid)) >> 22n) % 6n);
    return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;
  } catch {
    return "https://moondiety.com/media/logo.png";
  }
}

function getAppId(env) {
  const explicit = (env.DISCORD_CMD_APP_ID || "").trim();
  if (/^\d{15,22}$/.test(explicit)) return explicit;
  const tok = (env.CHANGELOG_BOT_TOKEN || "").trim();
  const first = tok.split(".")[0];
  if (!first) return "";
  try {
    const decoded = atob(first.replace(/-/g, "+").replace(/_/g, "/"));
    return /^\d{15,22}$/.test(decoded) ? decoded : "";
  } catch {
    return "";
  }
}

function getOption(data, name) {
  const list = Array.isArray(data && data.options) ? data.options : [];
  const found = list.find((o) => o && o.name === name);
  return found ? found.value : undefined;
}

function resolveTargetUser(interaction) {
  const caller = (interaction.member && interaction.member.user) || interaction.user || {};
  const optId = getOption(interaction.data, "user");
  if (optId && interaction.data && interaction.data.resolved && interaction.data.resolved.users) {
    const u = interaction.data.resolved.users[optId];
    if (u) return { user: u, isSelf: String(u.id) === String(caller.id) };
  }
  if (optId) return { user: { id: String(optId), username: "User" }, isSelf: String(optId) === String(caller.id) };
  return { user: caller, isSelf: true };
}

async function buildRankPayload(env, interaction, mode, deps) {
  const { user: target, isSelf } = resolveTargetUser(interaction);
  const uid = String(target.id || "");
  if (!/^\d{15,22}$/.test(uid)) {
    return { content: "Could not read that Discord user.", flags: 64 };
  }

  let dbUser = null;
  try {
    dbUser = await env.DB.prepare(
      "SELECT discord_id, username, avatar, created_at, hide_lb FROM users WHERE discord_id = ?"
    ).bind(uid).first();
  } catch {
    dbUser = await env.DB.prepare(
      "SELECT discord_id, username, avatar, created_at FROM users WHERE discord_id = ?"
    ).bind(uid).first().catch(() => null);
  }

  const displayName = (dbUser && dbUser.username) || target.global_name || target.username || "Discord User";
  const thumb = avatarUrl(uid, (dbUser && dbUser.avatar) || target.avatar);

  if (!dbUser) {
    return {
      embeds: [
        {
          color: COLOR_MUTED,
          author: { name: `${displayName} - Not Verified`, icon_url: thumb },
          description: isSelf
            ? "Your Discord account is not linked to Moondiety yet.\nRun Moondiety in Roblox and verify at **https://moondiety.com/verify** to start tracking your rank and stats."
            : `<@${uid}> has not verified their Discord account with Moondiety yet.`,
          footer: { text: "moondiety.com/leaderboard" },
        },
      ],
    };
  }

  if (dbUser.hide_lb && !isSelf) {
    return {
      embeds: [
        {
          color: COLOR_MUTED,
          author: { name: `${displayName} - Private Profile`, icon_url: thumb },
          description: "This player hid their stats from public rankings.",
          footer: { text: "moondiety.com/leaderboard" },
        },
      ],
    };
  }

  const { results: devRows } = await env.DB.prepare(
    "SELECT hwid FROM devices WHERE discord_id = ? ORDER BY linked_at"
  ).bind(uid).all();
  const hwids = (devRows || []).map((d) => d.hwid).filter(Boolean);

  const [lbPlaytime, lbRuns, directStats] = await Promise.all([
    deps.getLeaderboardData(env, "playtime").catch(() => null),
    mode === "stats" ? deps.getLeaderboardData(env, "runs").catch(() => null) : Promise.resolve(null),
    hwids.length && env.STATS_API_URL
      ? deps.fetchStats(env, "/stats/user?hwids=" + encodeURIComponent(hwids.join(",")), 7000).catch(() => null)
      : Promise.resolve(null),
  ]);

  const ptRow = lbPlaytime && Array.isArray(lbPlaytime.ranked)
    ? lbPlaytime.ranked.find((x) => String(x.discordId) === uid) || null
    : null;
  const runsRow = lbRuns && Array.isArray(lbRuns.ranked)
    ? lbRuns.ranked.find((x) => String(x.discordId) === uid) || null
    : null;

  const stats = directStats && typeof directStats.playtimeSec === "number"
    ? directStats
    : ptRow || { playtimeSec: 0, gamesPlayed: 0, runs: 0, streakDays: 0, topGame: "" };

  const totalRanked = lbPlaytime && Array.isArray(lbPlaytime.ranked) ? lbPlaytime.ranked.length : 0;
  const rankLabel = dbUser.hide_lb
    ? "Hidden"
    : ptRow
      ? `#${fmtNum(ptRow.rank)}${totalRanked ? ` / ${fmtNum(totalRanked)}` : ""}`
      : hwids.length ? "Unranked" : "No devices linked";

  const fields = [
    { name: "Global Rank", value: `**${rankLabel}**`, inline: true },
    { name: "Playtime", value: `**${fmtTime(stats.playtimeSec)}**`, inline: true },
    { name: "Daily Streak", value: `**${fmtNum(stats.streakDays)} days**`, inline: true },
    { name: "Total Runs", value: `**${fmtNum(stats.runs)}**`, inline: true },
    { name: "Games Played", value: `**${fmtNum(stats.gamesPlayed)}**`, inline: true },
    { name: "Top Game", value: stats.topGame ? `**${stats.topGame}**` : "None yet", inline: true },
  ];

  if (mode === "stats") {
    fields.push({ name: "Linked Devices", value: `**${hwids.length} / ${MAX_DEVICES}**`, inline: true });
    if (runsRow && !dbUser.hide_lb) {
      fields.push({ name: "Runs Rank", value: `**#${fmtNum(runsRow.rank)}**`, inline: true });
    }
    if (dbUser.created_at) {
      const sec = Math.floor(Number(dbUser.created_at) / 1000);
      if (sec > 1000000000) fields.push({ name: "Verified Since", value: `<t:${sec}:D>`, inline: true });
    }
  }

  return {
    embeds: [
      {
        color: COLOR_BRAND,
        author: {
          name: mode === "stats" ? `${displayName} - Moondiety Stats` : `${displayName} - Moondiety Rank`,
          icon_url: thumb,
          url: "https://moondiety.com/leaderboard",
        },
        thumbnail: { url: thumb },
        fields,
        footer: {
          text: dbUser.hide_lb ? "Profile hidden on public board (only you can see this)" : "moondiety.com/leaderboard",
        },
      },
    ],
  };
}

function parseChanges(raw) {
  try {
    const a = JSON.parse(raw);
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}

async function buildChangelogPayload(env, interaction) {
  const query = String(getOption(interaction.data, "game") || "").trim();
  if (query) {
    const matched = matchGame(query);
    if (!matched) {
      return {
        content: `Could not find a Moondiety game matching "${query}". Try something like \`mm2\`, \`blox fruits\`, \`dead rails\`, or \`universal\`.`,
        flags: 64,
      };
    }
    let rows = [];
    try {
      const res = await env.DB.prepare(
        "SELECT msg_id, game_name, ver, date, ts, changes FROM changelogs WHERE game_id = ? ORDER BY ts DESC, LENGTH(msg_id) DESC, msg_id DESC LIMIT 3"
      ).bind(matched.id).all();
      rows = res && res.results ? res.results : [];
    } catch {}

    if (!rows.length) {
      return {
        embeds: [
          {
            color: COLOR_MUTED,
            title: `${matched.name} - Changelog`,
            description: "No updates logged for this game yet. Check back soon!",
            footer: { text: "moondiety.com" },
          },
        ],
      };
    }

    const fields = rows.map((r) => {
      const lines = parseChanges(r.changes).slice(0, 8).map((c) => `- ${c}`).join("\n");
      const when = r.ts ? `<t:${r.ts}:R>` : r.date;
      return {
        name: `${fmtVer(r.ver)} (${r.date})`,
        value: `${when}\n${lines || "Updated script"}`.slice(0, 1020),
        inline: false,
      };
    });

    return {
      embeds: [
        {
          color: COLOR_BRAND,
          title: `${matched.name} - Latest Updates`,
          url: "https://moondiety.com/#updates",
          fields,
          footer: { text: "moondiety.com" },
        },
      ],
    };
  }

  let rows = [];
  try {
    const res = await env.DB.prepare(
      "SELECT msg_id, game_id, game_name, ver, date, ts, changes FROM changelogs ORDER BY ts DESC, LENGTH(msg_id) DESC, msg_id DESC LIMIT 5"
    ).all();
    rows = res && res.results ? res.results : [];
  } catch {}

  if (!rows.length) {
    return {
      embeds: [
        {
          color: COLOR_MUTED,
          title: "Moondiety - Recent Updates",
          description: "No updates synced yet. Check back in a few minutes!",
          footer: { text: "moondiety.com" },
        },
      ],
    };
  }

  const fields = rows.map((r) => {
    const changes = parseChanges(r.changes);
    const preview = changes.slice(0, 3).map((c) => `- ${c}`).join("\n");
    const extra = changes.length > 3 ? `\n*+${changes.length - 3} more*` : "";
    return {
      name: `${r.game_name} ${fmtVer(r.ver)}`,
      value: `${r.ts ? `<t:${r.ts}:R>` : r.date}\n${preview}${extra}`.slice(0, 1020),
      inline: false,
    };
  });

  return {
    embeds: [
      {
        color: COLOR_BRAND,
        title: "Moondiety - Latest Updates",
        url: "https://moondiety.com/#updates",
        fields,
        footer: { text: "Use /changelog game:<name> for a specific game" },
      },
    ],
  };
}

async function editOriginal(appId, token, payload) {
  await fetch(`${DISCORD}/webhooks/${appId}/${token}/messages/@original`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function handleDiscordInteractions(req, env, ctx, deps) {
  if (req.method !== "POST") return deps.json({ error: "Method not allowed" }, 405);

  const pubKey = (env.DISCORD_CMD_PUBLIC_KEY || "").trim();
  if (!pubKey) return deps.json({ error: "Discord interactions not configured" }, 503);

  const sig = req.headers.get("X-Signature-Ed25519") || "";
  const ts = req.headers.get("X-Signature-Timestamp") || "";
  const rawBody = await req.text();

  const valid = await verifyDiscordSig(pubKey, sig, ts, rawBody);
  if (!valid) return new Response("invalid signature", { status: 401 });

  let interaction;
  try {
    interaction = JSON.parse(rawBody);
  } catch {
    return deps.json({ error: "bad json" }, 400);
  }

  if (interaction.type === 1) {
    return deps.json({ type: 1 });
  }

  if (interaction.type !== 2 || !interaction.data) {
    return deps.json({ type: 4, data: { content: "Unsupported command.", flags: 64 } });
  }

  const name = interaction.data.name;
  const appId = interaction.application_id || getAppId(env);
  const token = interaction.token;

  if (name === "changelog") {
    const data = await buildChangelogPayload(env, interaction);
    return deps.json({ type: 4, data });
  }

  if (name === "banner") {
    const caller = (interaction.member && interaction.member.user) || interaction.user || {};
    const callerId = String(caller.id || "");
    const allowed = String(env.BANNER_ADMIN_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!allowed.length || !allowed.includes(callerId)) {
      return deps.json({ type: 4, data: { content: "Only the owner can use `/banner`.", flags: 64 } });
    }
    const clear = Boolean(getOption(interaction.data, "clear"));
    const gameRaw = String(getOption(interaction.data, "game") || "").trim();
    let targetId = "all";
    let targetLabel = "All Games";
    if (gameRaw) {
      const m = matchGame(gameRaw);
      if (!m) return deps.json({ type: 4, data: { content: `Unknown game "${gameRaw}".`, flags: 64 } });
      targetId = m.id;
      targetLabel = m.name;
    }
    const logToken = (env.CHANGELOG_BOT_TOKEN || "").trim();
    const logCh = (env.CHANGELOG_LOG_CHANNEL_ID || "").trim();
    const logAction = async (title, desc, color) => {
      if (!logToken || !logCh) return;
      await fetch(`${DISCORD}/channels/${logCh}/messages`, {
        method: "POST",
        headers: { Authorization: `Bot ${logToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          allowed_mentions: { parse: [] },
          embeds: [{
            color,
            title,
            description: desc,
            fields: [{ name: "By", value: `<@${callerId}>`, inline: true }, { name: "Scope", value: targetLabel, inline: true }],
            timestamp: new Date().toISOString(),
          }],
        }),
      }).catch(() => {});
    };
    if (clear) {
      await clearBanner(env, gameRaw ? targetId : "every");
      await logAction("Live Banner Cleared", "In-game news bar removed.", COLOR_MUTED);
      return deps.json({
        type: 4,
        data: { content: gameRaw ? `Cleared banner for **${targetLabel}**.` : "Cleared all active in-game banners.", flags: 64 },
      });
    }
    const text = String(getOption(interaction.data, "text") || "").trim();
    if (!text) {
      return deps.json({ type: 4, data: { content: "Provide `text` to set a banner, or `clear: true` to remove it.", flags: 64 } });
    }
    const kind = String(getOption(interaction.data, "kind") || "info");
    const hours = Number(getOption(interaction.data, "hours")) || 6;
    const res = await setBanner(env, { gameId: targetId, kind, text, hours });
    if (!res.ok) return deps.json({ type: 4, data: { content: res.error || "Failed to set banner.", flags: 64 } });
    const col = kind === "warn" ? 0xf59e0b : kind === "good" ? 0x22c55e : COLOR_BRAND;
    await logAction("Live Banner Set", `${res.status.text}\nExpires <t:${res.status.until}:R>`, col);
    return deps.json({
      type: 4,
      data: {
        flags: 64,
        embeds: [{
          color: col,
          title: `Live Banner Set (${targetLabel})`,
          description: res.status.text,
          fields: [
            { name: "Style", value: kind, inline: true },
            { name: "Expires", value: `<t:${res.status.until}:R>`, inline: true },
          ],
        }],
      },
    });
  }

  if (name === "rank" || name === "stats") {
    if (ctx && typeof ctx.waitUntil === "function" && appId && token) {
      let deferFlags = 0;
      try {
        const { user: tgt, isSelf } = resolveTargetUser(interaction);
        if (isSelf && tgt && /^\d{15,22}$/.test(String(tgt.id))) {
          const row = await env.DB.prepare("SELECT hide_lb FROM users WHERE discord_id = ?").bind(String(tgt.id)).first();
          if (row && row.hide_lb) deferFlags = 64;
        }
      } catch {}
      ctx.waitUntil((async () => {
        try {
          const payload = await buildRankPayload(env, interaction, name, deps);
          await editOriginal(appId, token, payload);
        } catch {
          await editOriginal(appId, token, { content: "Could not load stats right now. Try again in a minute." }).catch(() => {});
        }
      })());
      return deps.json(deferFlags ? { type: 5, data: { flags: deferFlags } } : { type: 5 });
    }
    const data = await buildRankPayload(env, interaction, name, deps);
    return deps.json({ type: 4, data });
  }

  return deps.json({ type: 4, data: { content: "Unknown command.", flags: 64 } });
}

export async function registerDiscordCommands(req, env, deps) {
  if (req.method !== "POST") return deps.json({ error: "Method not allowed" }, 405);
  const expected = (env.CHANGELOG_SYNC_KEY || env.STATS_API_KEY || "").trim();
  const provided = (req.headers.get("X-Admin-Key") || req.headers.get("X-Stats-Key") || "").trim();
  if (!expected || provided !== expected) return deps.json({ error: "unauthorized" }, 401);

  const botToken = (env.CHANGELOG_BOT_TOKEN || "").trim();
  const appId = getAppId(env);
  if (!botToken || !appId) {
    return deps.json({ error: "Missing CHANGELOG_BOT_TOKEN or DISCORD_CMD_APP_ID" }, 503);
  }

  const guildId = (env.GUILD_ID || "").trim();
  let scope = guildId ? "guild" : "global";
  let endpoint = guildId
    ? `${DISCORD}/applications/${appId}/guilds/${guildId}/commands`
    : `${DISCORD}/applications/${appId}/commands`;

  let r = await fetch(endpoint, {
    method: "PUT",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(SLASH_COMMANDS),
  });
  let body = await r.json().catch(() => null);
  if (!r.ok && scope === "guild" && r.status === 403) {
    scope = "global_fallback";
    r = await fetch(`${DISCORD}/applications/${appId}/commands`, {
      method: "PUT",
      headers: {
        Authorization: `Bot ${botToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(SLASH_COMMANDS),
    });
    body = await r.json().catch(() => null);
  }
  return deps.json({ ok: r.ok, status: r.status, scope, commands: body }, r.ok ? 200 : 502);
}
