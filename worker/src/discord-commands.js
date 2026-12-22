import { GAMES, matchGame } from "./changelogs.js";
import { setBanner, clearBanner } from "./community.js";
import { purgeConfigCache } from "./cloud-configs.js";

const DISCORD = "https://discord.com/api/v10";
const SITE = "https://moondiety.com";
const BANNER_URL = `${SITE}/media/banner.jpg`;
const LOGO_URL = `${SITE}/media/logo.png`;
const LOADER_LINE = 'loadstring(game:HttpGet("https://moondiety.com/loader"))()';
const COLOR_BRAND = 0xeb1e55;
const COLOR_ROSE = 0xdc2655;
const COLOR_GOLD = 0xfbbf24;
const COLOR_SILVER = 0xe2e8f0;
const COLOR_BRONZE = 0xfdba74;
const COLOR_MUTED = 0x2b2d31;
const MAX_DEVICES = 8;
const enc = new TextEncoder();

const WIDE_BANNERS = new Set([
  "99-nights-in-the-forest",
  "blox-fruits",
  "dead-rails",
  "grow-a-garden",
  "murder-mystery-2",
  "rivals",
]);

const GAME_THUMBS = new Set([
  "100-days-at-sea", "100-miles-down-the-river", "99-nights-in-the-forest", "ability-arena",
  "adopt-me", "anime-pixel-legends", "blox-fruits", "bloxstrike", "brookhaven", "dead-rails",
  "dont-splash", "doors", "drain-the-lake", "escape-tsunami-for-brainrots", "evade",
  "feed-a-mosquito", "find-the-anomality", "fisch", "fling-things-and-people", "forsaken",
  "grow-a-garden", "grow-a-garden-2", "ink-game", "jujutsu-shenanigans", "kit-pvp-ffa",
  "land-or-die", "murder-mystery-2", "murderers-vs-sheriffs-duels", "plant-vs-brainrot",
  "rivals", "road-to-area-51", "snipe-for-animals", "sniper-arena", "spts",
  "steal-a-brainrot", "steal-an-egg", "the-strongest-battlegrounds", "throw-a-seed",
  "throw-an-egg-into-space", "throw-food-for-animals", "tower-of-hell",
  "unstable-smp-ffa", "voxel-wars",
]);

export const SLASH_COMMANDS = [
  {
    name: "rank",
    description: "Check someone's Moondiety rank",
    options: [
      { name: "user", description: "Pick a user (leave blank for yourself)", type: 6, required: false },
    ],
  },
  {
    name: "stats",
    description: "Full Moondiety stats card",
    options: [
      { name: "user", description: "Pick a user (leave blank for yourself)", type: 6, required: false },
    ],
  },
  {
    name: "leaderboard",
    description: "Top 10 Moondiety players",
    options: [
      {
        name: "sort",
        description: "What to sort by",
        type: 3,
        required: false,
        choices: [
          { name: "Playtime", value: "playtime" },
          { name: "Total Runs", value: "runs" },
          { name: "Games Played", value: "games" },
          { name: "Daily Streak", value: "streak" },
        ],
      },
    ],
  },
  {
    name: "changelog",
    description: "Latest script updates",
    options: [
      { name: "game", description: "Game name or short tag (mm2, bf, dr...)", type: 3, required: false },
    ],
  },
  {
    name: "games",
    description: "Check if a game is supported",
    options: [
      { name: "search", description: "Game name to check", type: 3, required: false },
    ],
  },
  {
    name: "script",
    description: "Get the Moondiety loader script",
  },
  {
    name: "config",
    description: "Look up a Cloud Config share code",
    options: [
      { name: "code", description: "Code like MD-ABC123 or 10-digit code", type: 3, required: true },
      { name: "delete", description: "Owner only: remove a community config", type: 5, required: false },
    ],
  },
  {
    name: "banner",
    description: "Owner only: set or clear the in-game news bar",
    default_member_permissions: "8",
    options: [
      { name: "text", description: "Message shown under the UI (max 120 chars)", type: 3, required: false },
      {
        name: "kind",
        description: "Color style",
        type: 3,
        required: false,
        choices: [
          { name: "Info", value: "info" },
          { name: "Good (green)", value: "good" },
          { name: "Warning (amber)", value: "warn" },
        ],
      },
      { name: "game", description: "Single game name/tag (blank = all games)", type: 3, required: false },
      { name: "hours", description: "Hours to keep it up (default 6, max 168)", type: 10, required: false },
      { name: "clear", description: "True to remove the banner now", type: 5, required: false },
    ],
  },
  {
    name: "verifystats",
    description: "Owner only: verification joins, leavers, and pull-back stats",
    default_member_permissions: "8",
  },
];

function hexToBytes(hex) {
  if (typeof hex !== "string" || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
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

function gameSlug(name, gameId) {
  if (String(gameId) === "0") return "universal-hub";
  return String(name || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function gameMedia(name, gameId) {
  const slug = gameSlug(name, gameId);
  return {
    slug,
    thumb: GAME_THUMBS.has(slug) ? `${SITE}/media/games/${slug}.webp` : LOGO_URL,
    banner: WIDE_BANNERS.has(slug) ? `${SITE}/media/games/${slug}-banner.webp` : null,
    pageUrl: `${SITE}/games?game=${encodeURIComponent(slug)}`,
  };
}

function linkRow(buttons) {
  return [
    {
      type: 1,
      components: buttons.map((b) => ({
        type: 2,
        style: 5,
        label: b.label,
        url: b.url,
      })),
    },
  ];
}

function avatarUrl(uid, hash) {
  if (hash) return `https://cdn.discordapp.com/avatars/${uid}/${hash}.png?size=128`;
  try {
    const idx = Number((BigInt(String(uid)) >> 22n) % 6n);
    return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;
  } catch {
    return LOGO_URL;
  }
}

function rankColor(rank) {
  if (rank === 1) return COLOR_GOLD;
  if (rank === 2) return COLOR_SILVER;
  if (rank === 3) return COLOR_BRONZE;
  if (rank && rank <= 10) return COLOR_BRAND;
  return COLOR_ROSE;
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

function parseChanges(raw) {
  try {
    const a = JSON.parse(raw);
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}

async function buildRankPayload(env, interaction, mode, deps) {
  const { user: target, isSelf } = resolveTargetUser(interaction);
  const uid = String(target.id || "");
  if (!/^\d{15,22}$/.test(uid)) {
    return { content: "Couldn't find that user.", flags: 64 };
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

  const displayName = (dbUser && dbUser.username) || target.global_name || target.username || "User";
  const thumb = avatarUrl(uid, (dbUser && dbUser.avatar) || target.avatar);

  if (!dbUser) {
    return {
      embeds: [
        {
          color: COLOR_MUTED,
          author: { name: displayName, icon_url: thumb },
          description: isSelf
            ? "Your Discord isn't linked yet. Run Moondiety in Roblox and verify on the site to start tracking your rank."
            : `<@${uid}> hasn't linked their Discord to Moondiety yet.`,
          footer: { text: "moondiety.com", icon_url: LOGO_URL },
        },
      ],
      components: linkRow([
        { label: "Verify Account", url: `${SITE}/verify` },
        { label: "Rankings", url: `${SITE}/leaderboard` },
      ]),
    };
  }

  if (dbUser.hide_lb && !isSelf) {
    return {
      embeds: [
        {
          color: COLOR_MUTED,
          author: { name: displayName, icon_url: thumb },
          description: "This player turned on privacy mode, so their rank is hidden.",
          footer: { text: "moondiety.com/leaderboard", icon_url: LOGO_URL },
        },
      ],
    };
  }

  const { results: devRows } = await env.DB.prepare(
    "SELECT hwid FROM devices WHERE discord_id = ? ORDER BY linked_at"
  ).bind(uid).all();
  const hwids = (devRows || []).map((d) => d.hwid).filter(Boolean);

  const [lbPlaytime, lbRuns, lbStreak, directStats] = await Promise.all([
    deps.getLeaderboardData(env, "playtime").catch(() => null),
    mode === "stats" ? deps.getLeaderboardData(env, "runs").catch(() => null) : Promise.resolve(null),
    mode === "stats" ? deps.getLeaderboardData(env, "streak").catch(() => null) : Promise.resolve(null),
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
  const streakRow = lbStreak && Array.isArray(lbStreak.ranked)
    ? lbStreak.ranked.find((x) => String(x.discordId) === uid) || null
    : null;

  const stats = directStats && typeof directStats.playtimeSec === "number"
    ? directStats
    : ptRow || { playtimeSec: 0, gamesPlayed: 0, runs: 0, streakDays: 0, topGame: "" };

  const totalRanked = lbPlaytime && Array.isArray(lbPlaytime.ranked) ? lbPlaytime.ranked.length : 0;
  const verifiedTotal = lbPlaytime && lbPlaytime.global && lbPlaytime.global.verifiedUsers
    ? Number(lbPlaytime.global.verifiedUsers)
    : totalRanked;

  const directRank = directStats && Number(directStats.rank) > 0 ? Number(directStats.rank) : null;
  const effectiveRank = dbUser.hide_lb ? null : (ptRow ? ptRow.rank : directRank);

  let rankLine;
  if (dbUser.hide_lb) {
    rankLine = "`Hidden`  ·  only you can see this";
  } else if (effectiveRank) {
    const pct = verifiedTotal > 0 ? Math.max(1, Math.ceil((effectiveRank / verifiedTotal) * 100)) : null;
    rankLine = `**#${fmtNum(effectiveRank)}**` + (pct && pct <= 50 ? `  ·  Top ${pct}%` : "") + (verifiedTotal ? `  ·  ${fmtNum(verifiedTotal)} verified` : "");
  } else if (!hwids.length) {
    rankLine = "No device linked yet";
  } else if (Number(stats.playtimeSec) > 0 || Number(stats.runs) > 0) {
    rankLine = `Outside Top ${fmtNum(Math.max(1000, totalRanked))}  ·  keep playing to climb in`;
  } else {
    rankLine = "No runs tracked yet";
  }

  const fields = [
    { name: "Playtime", value: `\`${fmtTime(stats.playtimeSec)}\``, inline: true },
    { name: "Total Runs", value: `\`${fmtNum(stats.runs)}\``, inline: true },
    { name: "Streak", value: `\`${fmtNum(stats.streakDays)}d\``, inline: true },
    { name: "Games", value: `\`${fmtNum(stats.gamesPlayed)}\``, inline: true },
    { name: "Top Game", value: stats.topGame ? `**${stats.topGame}**` : "None yet", inline: true },
  ];

  if (mode === "stats") {
    fields.push({ name: "Devices", value: `\`${hwids.length} / ${MAX_DEVICES}\``, inline: true });
    if (!dbUser.hide_lb && (runsRow || streakRow)) {
      const extras = [];
      if (runsRow) extras.push(`Runs **#${fmtNum(runsRow.rank)}**`);
      if (streakRow) extras.push(`Streak **#${fmtNum(streakRow.rank)}**`);
      fields.push({ name: "Other Ranks", value: extras.join("  ·  "), inline: true });
    }
    if (dbUser.created_at) {
      const sec = Math.floor(Number(dbUser.created_at) / 1000);
      if (sec > 1000000000) fields.push({ name: "Verified", value: `<t:${sec}:R>`, inline: true });
    }
  }

  let bannerImage = null;
  if (stats.topGame) {
    const matchedTop = matchGame(stats.topGame);
    if (matchedTop) {
      const m = gameMedia(matchedTop.name, matchedTop.id);
      if (m.banner) bannerImage = m.banner;
    }
  }
  if (!bannerImage && (mode === "stats" || (effectiveRank && effectiveRank <= 10))) {
    bannerImage = BANNER_URL;
  }

  const embed = {
    color: rankColor(effectiveRank),
    author: { name: displayName, icon_url: thumb, url: `${SITE}/leaderboard` },
    description: rankLine,
    thumbnail: { url: thumb },
    fields,
    footer: {
      text: dbUser.hide_lb ? "Hidden from public board" : "moondiety.com/leaderboard",
      icon_url: LOGO_URL,
    },
  };
  if (bannerImage) embed.image = { url: bannerImage };

  return {
    embeds: [embed],
    components: linkRow([
      { label: "Top 100", url: `${SITE}/leaderboard` },
      { label: "Dashboard", url: `${SITE}/dashboard` },
    ]),
  };
}

async function buildLeaderboardPayload(env, interaction, deps) {
  const sortRaw = String(getOption(interaction.data, "sort") || "playtime");
  const sort = ["playtime", "runs", "games", "streak"].includes(sortRaw) ? sortRaw : "playtime";
  const labels = { playtime: "Playtime", runs: "Total Runs", games: "Games Played", streak: "Daily Streak" };

  const data = await deps.getLeaderboardData(env, sort).catch(() => null);
  const top = data && Array.isArray(data.entries) ? data.entries.slice(0, 10) : [];

  if (!top.length) {
    return {
      embeds: [
        {
          color: COLOR_MUTED,
          title: "Moondiety Top 10",
          description: "Rankings are refreshing right now, try again in a minute.",
          footer: { text: "moondiety.com/leaderboard", icon_url: LOGO_URL },
        },
      ],
      components: linkRow([{ label: "Open Rankings", url: `${SITE}/leaderboard` }]),
    };
  }

  const valOf = (e) => {
    if (sort === "runs") return `${fmtNum(e.runs)} runs`;
    if (sort === "games") return `${fmtNum(e.gamesPlayed)} games`;
    if (sort === "streak") return `${fmtNum(e.streakDays)}d`;
    return fmtTime(e.playtimeSec);
  };

  const lines = top.map((e, i) => {
    const pos = String(e.rank || i + 1).padStart(2, " ");
    const game = e.topGame ? ` · ${e.topGame}` : "";
    return `\`#${pos}\` **${e.username || "Player"}** · \`${valOf(e)}\`${game}`;
  });

  const g = data.global || {};
  const metaParts = [];
  if (g.verifiedUsers) metaParts.push(`${fmtNum(g.verifiedUsers)} verified`);
  if (g.totalRuns) metaParts.push(`${fmtNum(g.totalRuns)} total runs`);
  if (g.totalPlaytimeSec) metaParts.push(`${fmtTime(g.totalPlaytimeSec)} played`);

  return {
    embeds: [
      {
        color: COLOR_BRAND,
        author: { name: `Top 10 · ${labels[sort]}`, icon_url: LOGO_URL, url: `${SITE}/leaderboard` },
        description: lines.join("\n"),
        image: { url: BANNER_URL },
        footer: {
          text: metaParts.length ? metaParts.join(" · ") : "moondiety.com/leaderboard",
          icon_url: LOGO_URL,
        },
      },
    ],
    components: linkRow([
      { label: "Full Top 100", url: `${SITE}/leaderboard` },
      { label: "Verify Account", url: `${SITE}/verify` },
    ]),
  };
}

async function buildChangelogPayload(env, interaction) {
  const query = String(getOption(interaction.data, "game") || "").trim();
  if (query) {
    const matched = matchGame(query);
    if (!matched) {
      return {
        content: `Couldn't find "${query}". Try something like \`mm2\`, \`bf\`, \`dead rails\`, or \`universal\`.`,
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

    const media = gameMedia(matched.name, matched.id);
    if (!rows.length) {
      return {
        embeds: [
          {
            color: COLOR_MUTED,
            title: matched.name,
            description: "No updates logged for this game yet.",
            thumbnail: { url: media.thumb },
            footer: { text: "moondiety.com", icon_url: LOGO_URL },
          },
        ],
        components: linkRow([{ label: "View Game", url: media.pageUrl }]),
      };
    }

    const fields = rows.map((r) => {
      const lines = parseChanges(r.changes).slice(0, 8).map((c) => `• ${c}`).join("\n");
      const when = r.ts ? `<t:${r.ts}:R>` : r.date;
      return {
        name: `${fmtVer(r.ver)} · ${r.date}`,
        value: `${when}\n${lines || "Updated script"}`.slice(0, 1020),
        inline: false,
      };
    });

    const embed = {
      color: COLOR_BRAND,
      author: { name: `${matched.name} Updates`, icon_url: LOGO_URL, url: media.pageUrl },
      thumbnail: { url: media.thumb },
      fields,
      footer: { text: "moondiety.com", icon_url: LOGO_URL },
    };
    if (media.banner) embed.image = { url: media.banner };

    return {
      embeds: [embed],
      components: linkRow([
        { label: "View Features", url: media.pageUrl },
        { label: "All Updates", url: `${SITE}/#updates` },
      ]),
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
          title: "Recent Updates",
          description: "Nothing synced yet, check back in a minute.",
          footer: { text: "moondiety.com", icon_url: LOGO_URL },
        },
      ],
    };
  }

  const fields = rows.map((r) => {
    const changes = parseChanges(r.changes);
    const preview = changes.slice(0, 3).map((c) => `• ${c}`).join("\n");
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
        author: { name: "Latest Updates", icon_url: LOGO_URL, url: `${SITE}/#updates` },
        fields,
        image: { url: BANNER_URL },
        footer: { text: "Tip: /changelog game:mm2", icon_url: LOGO_URL },
      },
    ],
    components: linkRow([
      { label: "All Updates", url: `${SITE}/#updates` },
      { label: "Supported Games", url: `${SITE}/games` },
    ]),
  };
}

async function buildGamesPayload(env, interaction) {
  const query = String(getOption(interaction.data, "search") || "").trim();
  if (query) {
    const matched = matchGame(query);
    if (!matched) {
      return {
        embeds: [
          {
            color: COLOR_MUTED,
            title: "Not on the list yet",
            description: `No dedicated script for **${query.slice(0, 60)}** yet.\nIf you run the loader there, Moondiety opens **Universal Hub** automatically.`,
            thumbnail: { url: LOGO_URL },
            footer: { text: "moondiety.com/games", icon_url: LOGO_URL },
          },
        ],
        components: linkRow([{ label: "Browse All Games", url: `${SITE}/games` }]),
      };
    }

    const [latest, verRow] = await Promise.all([
      env.DB.prepare("SELECT ver, ts FROM changelogs WHERE game_id = ? ORDER BY ts DESC LIMIT 1").bind(matched.id).first().catch(() => null),
      env.DB.prepare("SELECT flow_ver FROM changelog_versions WHERE game_id = ?").bind(matched.id).first().catch(() => null),
    ]);
    const bestVer = Math.max(parseInt(latest?.ver || "0", 10) || 0, Number(verRow?.flow_ver || 0));
    const media = gameMedia(matched.name, matched.id);

    const fields = [
      { name: "Status", value: "`Supported · Keyless`", inline: true },
      { name: "Version", value: `\`${bestVer > 0 ? fmtVer(bestVer) : "v2.1"}\``, inline: true },
    ];
    if (latest && latest.ts) {
      fields.push({ name: "Last Update", value: `<t:${latest.ts}:R>`, inline: true });
    }

    const embed = {
      color: COLOR_BRAND,
      author: { name: matched.name, icon_url: LOGO_URL, url: media.pageUrl },
      description: matched.id === "0"
        ? "Loads automatically in any other Roblox game."
        : `Included in the main Moondiety loader. Just run \`/script\` in-game.`,
      thumbnail: { url: media.thumb },
      fields,
      footer: { text: `Game ID: ${matched.id}`, icon_url: LOGO_URL },
    };
    if (media.banner) embed.image = { url: media.banner };

    return {
      embeds: [embed],
      components: linkRow([
        { label: "View Features", url: media.pageUrl },
        { label: "All Games", url: `${SITE}/games` },
      ]),
    };
  }

  const count = GAMES.filter((g) => g.id !== "0").length;
  const popular = ["Blox Fruits", "Murder Mystery 2", "Dead Rails", "Adopt Me", "Grow A Garden", "99 Nights In The Forest", "Fisch", "Rivals", "Evade", "Blade Ball", "Forsaken", "Doors"];
  return {
    embeds: [
      {
        color: COLOR_BRAND,
        author: { name: `Moondiety · ${count} Games + Universal`, icon_url: LOGO_URL, url: `${SITE}/games` },
        description: `One loader handles every game automatically, or opens **Universal Hub** anywhere else.\n\n**Popular:**\n${popular.map((g) => `\`${g}\``).join("  ")}`,
        image: { url: BANNER_URL },
        footer: { text: "Use /games search:<name> to check any game", icon_url: LOGO_URL },
      },
    ],
    components: linkRow([
      { label: `Browse All ${count} Games`, url: `${SITE}/games` },
      { label: "Premium", url: `${SITE}/shop` },
    ]),
  };
}

function buildScriptPayload() {
  return {
    embeds: [
      {
        color: COLOR_BRAND,
        author: { name: "Moondiety Loader", icon_url: LOGO_URL, url: SITE },
        description: `\`\`\`lua\n${LOADER_LINE}\n\`\`\`\nKeyless, auto-detects your game, works on PC and mobile.`,
        image: { url: BANNER_URL },
        footer: { text: "moondiety.com", icon_url: LOGO_URL },
      },
    ],
    components: linkRow([
      { label: "Supported Games", url: `${SITE}/games` },
      { label: "Rankings", url: `${SITE}/leaderboard` },
      { label: "Premium", url: `${SITE}/shop` },
    ]),
  };
}

async function buildConfigPayload(env, interaction) {
  const rawCode = String(getOption(interaction.data, "code") || "").trim();
  const upper = rawCode.toUpperCase();
  const wantDel = Boolean(getOption(interaction.data, "delete"));

  if (wantDel) {
    const caller = (interaction.member && interaction.member.user) || interaction.user || {};
    const allowed = String(env.BANNER_ADMIN_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!allowed.length || !allowed.includes(String(caller.id || ""))) {
      return { content: "Only the owner can delete community configs.", flags: 64 };
    }
    const existing = await env.DB.prepare("SELECT code, game_id, title FROM community_configs WHERE code = ?").bind(upper).first().catch(() => null);
    if (!existing) return { content: `No community config found for \`${upper}\`.`, flags: 64 };
    await env.DB.batch([
      env.DB.prepare("DELETE FROM community_configs WHERE code = ?").bind(upper),
      env.DB.prepare("DELETE FROM config_likes WHERE code = ?").bind(upper),
    ]);
    await purgeConfigCache(String(existing.game_id || ""), upper);
    return { content: `Removed community config **${existing.title}** (\`${upper}\`).`, flags: 64 };
  }

  if (/^MD-[A-Z0-9]{4,12}$/.test(upper)) {
    const comm = await env.DB.prepare(
      "SELECT code, game_id, game_name, kind, title, description, author_name, likes, uses FROM community_configs WHERE code = ?"
    ).bind(upper).first().catch(() => null);
    if (comm) {
      const media = gameMedia(comm.game_name, comm.game_id);
      return {
        embeds: [
          {
            color: COLOR_BRAND,
            author: { name: `${comm.title} · by ${comm.author_name}`, icon_url: LOGO_URL },
            description: `${comm.description}\n\nPaste \`${comm.code}\` into **Configs** inside the Moondiety menu to load it.`,
            thumbnail: { url: media.thumb },
            fields: [
              { name: "Code", value: `\`${comm.code}\``, inline: true },
              { name: "Game", value: `**${comm.game_name}**`, inline: true },
              { name: "Likes / Uses", value: `\`${fmtNum(comm.likes)} likes · ${fmtNum(comm.uses)} uses\``, inline: true },
            ],
            footer: { text: "moondiety.com/config", icon_url: LOGO_URL },
          },
        ],
        components: linkRow([{ label: "Explore Configs", url: `${SITE}/config` }]),
      };
    }

    const row = await env.DB.prepare(
      "SELECT code, game_id, name, kind, updated_at FROM cloud_short_configs WHERE code = ?"
    ).bind(upper).first().catch(() => null);
    if (!row) return { content: `No config found for \`${upper}\`. Double check the code.`, flags: 64 };

    const g = GAMES.find((x) => x.id === String(row.game_id));
    const gName = g ? g.name : `Game ${row.game_id}`;
    const media = gameMedia(gName, row.game_id);

    return {
      embeds: [
        {
          color: COLOR_BRAND,
          author: { name: row.name, icon_url: LOGO_URL },
          description: `Paste \`${row.code}\` into **Configs** inside the Moondiety menu to load it.`,
          thumbnail: { url: media.thumb },
          fields: [
            { name: "Code", value: `\`${row.code}\``, inline: true },
            { name: "Game", value: `**${gName}**`, inline: true },
            { name: "Type", value: row.kind === "ui" ? "UI Preset" : "Script Config", inline: true },
          ],
          footer: { text: "moondiety.com/config", icon_url: LOGO_URL },
        },
      ],
      components: linkRow([{ label: "Configs", url: `${SITE}/config` }]),
    };
  }

  if (/^[0-9]{10}$/.test(rawCode)) {
    const row = await env.DB.prepare(
      "SELECT code, universe_id, name, kind FROM cloud_presets WHERE code = ?"
    ).bind(rawCode).first().catch(() => null);
    if (!row) return { content: `No public preset found for \`${rawCode}\`.`, flags: 64 };

    const g = GAMES.find((x) => x.id === String(row.universe_id));
    const gName = g ? g.name : `Universe ${row.universe_id}`;
    const media = gameMedia(gName, row.universe_id);

    return {
      embeds: [
        {
          color: COLOR_BRAND,
          author: { name: row.name, icon_url: LOGO_URL },
          description: `Open **Cloud Configs** on the site or enter \`${row.code}\` to import this preset.`,
          thumbnail: { url: media.thumb },
          fields: [
            { name: "Code", value: `\`${row.code}\``, inline: true },
            { name: "Game", value: `**${gName}**`, inline: true },
            { name: "Type", value: row.kind === "script" ? "Script Config" : "UI Preset", inline: true },
          ],
          footer: { text: "moondiety.com/config", icon_url: LOGO_URL },
        },
      ],
      components: linkRow([{ label: "Open Configs", url: `${SITE}/config` }]),
    };
  }

  return { content: "Enter a share code like `MD-ABC123` or a 10-digit preset code.", flags: 64 };
}

async function buildVerifyStatsPayload(env, interaction) {
  const caller = (interaction.member && interaction.member.user) || interaction.user || {};
  const allowed = String(env.BANNER_ADMIN_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!allowed.length || !allowed.includes(String(caller.id || ""))) {
    return { content: "Only the owner can view `/verifystats`.", flags: 64 };
  }

  const now = Date.now();
  const dayAgo = now - 86400 * 1000;
  const weekAgo = now - 7 * 86400 * 1000;
  const rejoinDays = Math.max(1, Number(env.REJOIN_DAYS) || 7);
  const pullCutoff = now - rejoinDays * 86400 * 1000;
  const today = new Date().toISOString().slice(0, 10);

  const [
    totalRow,
    devRow,
    new24Row,
    new7dRow,
    leftNowRow,
    readyPullRow,
    tokRow,
    metaRes,
    dailyRes,
  ] = await Promise.all([
    env.DB.prepare("SELECT v AS n FROM meta WHERE k = 'users_count'").first().catch(() => null),
    env.DB.prepare("SELECT COUNT(*) AS n FROM devices").first().catch(() => null),
    env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE created_at >= ?").bind(dayAgo).first().catch(() => null),
    env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE created_at >= ?").bind(weekAgo).first().catch(() => null),
    env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE left_at IS NOT NULL").first().catch(() => null),
    env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE left_at IS NOT NULL AND left_at <= ? AND refresh_tok IS NOT NULL").bind(pullCutoff).first().catch(() => null),
    env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE refresh_tok IS NOT NULL").first().catch(() => null),
    env.DB.prepare("SELECT k, v FROM meta WHERE k LIKE 'verify_%'").all().catch(() => ({ results: [] })),
    env.DB.prepare("SELECT day, new_users, auto_joined, left_detected, pulled_back, pull_failed FROM verify_daily ORDER BY day DESC LIMIT 7").all().catch(() => ({ results: [] })),
  ]);

  const metaMap = {};
  for (const r of metaRes?.results || []) metaMap[r.k] = Number(r.v) || 0;
  const days = dailyRes?.results || [];
  const todayRow = days.find((d) => d.day === today) || { new_users: 0, auto_joined: 0, left_detected: 0, pulled_back: 0, pull_failed: 0 };

  const histLines = days.slice(0, 5).map((d) => {
    return `\`${d.day}\` · +${fmtNum(d.new_users)} new · ${fmtNum(d.auto_joined)} joined · ${fmtNum(d.left_detected)} left · ${fmtNum(d.pulled_back)} pulled`;
  });

  const fields = [
    { name: "Total Verified", value: `**${fmtNum(totalRow?.n)}**`, inline: true },
    { name: "Linked Devices", value: `\`${fmtNum(devRow?.n)}\``, inline: true },
    { name: "Rejoin Tokens", value: `\`${fmtNum(tokRow?.n)}\``, inline: true },
    { name: "New (24h / 7d)", value: `\`+${fmtNum(new24Row?.n)}\` / \`+${fmtNum(new7dRow?.n)}\``, inline: true },
    { name: "Currently Left", value: `\`${fmtNum(leftNowRow?.n)}\` (${fmtNum(readyPullRow?.n)} ready to pull)`, inline: true },
    { name: "Today Activity", value: `Joined \`${fmtNum(todayRow.auto_joined)}\` · Left \`${fmtNum(todayRow.left_detected)}\` · Pulled \`${fmtNum(todayRow.pulled_back)}\``, inline: true },
    { name: "Tracked Totals (since enabled)", value: `Auto-Joined \`${fmtNum(metaMap.verify_auto_joined)}\` · Left \`${fmtNum(metaMap.verify_left_detected)}\` · Pulled Back \`${fmtNum(metaMap.verify_pulled_back)}\` · Pull Failed \`${fmtNum(metaMap.verify_pull_failed)}\``, inline: false },
  ];

  if (histLines.length) {
    fields.push({ name: "Recent Days", value: histLines.join("\n"), inline: false });
  }

  return {
    flags: 64,
    embeds: [
      {
        color: COLOR_BRAND,
        author: { name: "Verification & Auto-Rejoin Stats", icon_url: LOGO_URL },
        description: `Auto-rejoin waits **${rejoinDays} days** after a user leaves before pulling them back.`,
        fields,
        footer: { text: "Only you can see this · api.moondiety.com", icon_url: LOGO_URL },
        timestamp: new Date().toISOString(),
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

  if (interaction.type === 1) return deps.json({ type: 1 });
  if (interaction.type !== 2 || !interaction.data) {
    return deps.json({ type: 4, data: { content: "Unsupported command.", flags: 64 } });
  }

  const name = interaction.data.name;
  const appId = interaction.application_id || getAppId(env);
  const token = interaction.token;

  if (name === "script") return deps.json({ type: 4, data: buildScriptPayload() });
  if (name === "changelog") return deps.json({ type: 4, data: await buildChangelogPayload(env, interaction) });
  if (name === "games") return deps.json({ type: 4, data: await buildGamesPayload(env, interaction) });
  if (name === "config") return deps.json({ type: 4, data: await buildConfigPayload(env, interaction) });
  if (name === "verifystats") {
    if (ctx && typeof ctx.waitUntil === "function" && appId && token) {
      ctx.waitUntil((async () => {
        try {
          await editOriginal(appId, token, await buildVerifyStatsPayload(env, interaction));
        } catch {
          await editOriginal(appId, token, { content: "Couldn't load verify stats right now." }).catch(() => {});
        }
      })());
      return deps.json({ type: 5, data: { flags: 64 } });
    }
    return deps.json({ type: 4, data: await buildVerifyStatsPayload(env, interaction) });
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
      return deps.json({ type: 4, data: { content: "Add `text` to set a banner, or `clear: true` to remove it.", flags: 64 } });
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
          title: `Banner live (${targetLabel})`,
          description: res.status.text,
          fields: [
            { name: "Style", value: kind, inline: true },
            { name: "Expires", value: `<t:${res.status.until}:R>`, inline: true },
          ],
        }],
      },
    });
  }

  if (name === "leaderboard") {
    if (ctx && typeof ctx.waitUntil === "function" && appId && token) {
      ctx.waitUntil((async () => {
        try {
          await editOriginal(appId, token, await buildLeaderboardPayload(env, interaction, deps));
        } catch {
          await editOriginal(appId, token, { content: "Couldn't load the leaderboard right now, try again in a bit." }).catch(() => {});
        }
      })());
      return deps.json({ type: 5 });
    }
    return deps.json({ type: 4, data: await buildLeaderboardPayload(env, interaction, deps) });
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
          await editOriginal(appId, token, { content: "Couldn't load stats right now, try again in a minute." }).catch(() => {});
        }
      })());
      return deps.json(deferFlags ? { type: 5, data: { flags: deferFlags } } : { type: 5 });
    }
    return deps.json({ type: 4, data: await buildRankPayload(env, interaction, name, deps) });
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
