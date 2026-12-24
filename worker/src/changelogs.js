import { getActiveBanner } from "./community.js";

const DISCORD = "https://discord.com/api/v10";
const FLOWAUTH = "https://flowauth.net/v1";
const ENABLED_UI_FEATURES = ["configs", "prefs"];
const CACHE_ORIGIN = "https://api.moondiety.com/_cache/changelogs";
const CHECK_EMOJI = "%E2%9C%85";
const QUESTION_EMOJI = "%E2%9D%93";
const REACT_WINDOW_MS = 14 * 86400 * 1000;
const MAX_REACTIONS_PER_RUN = 12;
const MAX_AUDIT_LOGS_PER_RUN = 10;
const COLOR_NEW = 0x22c55e;
const COLOR_EDIT = 0x3b82f6;
const COLOR_DEL = 0xef4444;
const COLOR_WARN = 0xf59e0b;
const LANG_TAGS = new Set([
  "txt", "text", "md", "markdown", "diff", "yaml", "yml",
  "ini", "lua", "luau", "json", "fix", "arm", "ansi",
  "bash", "sh", "cs", "py", "js", "ts", "xml", "toml"
]);

export const GAMES = [
  { id: "0", name: "Universal", hash: "77b23a38dbb3b594349bfb4e964a73d0", aliases: ["universal", "uni", "ui", "uilib", "ui lib", "lib", "library", "hub", "loader", "moondiety", "all", "global", "general"] },
  { id: "9167377564", name: "100 Days At Sea", hash: "fb490005b88eac44ee36afd7591c6a77", aliases: ["100 days at sea", "100 days", "100das"] },
  { id: "10770526777", name: "100 Miles Down the River", hash: "cff406510d0e592776479258cff69d2f", aliases: ["100 miles down the river", "100 miles", "100mdtr"] },
  { id: "7326934954", name: "99 Nights In The Forest", hash: "e0fdcd629496a4f626d8e35fce183b6f", aliases: ["99 nights in the forest", "99 nights", "99nights", "99nitf", "99n"] },
  { id: "10230942274", name: "Ability Arena", hash: "97d0f158aff6510052b59be7e80cb5b9", aliases: ["ability arena", "abilityarena"] },
  { id: "383310974", name: "Adopt Me", hash: "f815f350753c08478e6c851758258b18", aliases: ["adopt me", "adoptme", "am"] },
  { id: "994732206", name: "Blox Fruits", hash: "59f90c9ca845a43e83bab2c080324b5b", aliases: ["blox fruits", "bloxfruits", "blox fruit", "bloxfruit", "bf"] },
  { id: "7633926880", name: "Bloxstrike", hash: "c59cff17f48f1c23e8a9518ecc8e8050", aliases: ["bloxstrike", "blox strike", "bs"] },
  { id: "10774764208", name: "Anime Pixel Legends", hash: "731821b457a0696f4c4f0cb08e89d05c", aliases: ["anime pixel legends", "anime pixel", "apl"] },
  { id: "7008097940", name: "Ink Game", hash: "0643bf79a0143a7939ce7f4e21bcda8e", aliases: ["ink game", "inkgame", "ink"] },
  { id: "1686885941", name: "Brookhaven", hash: "9dcc495d5da6795f3e476929cfee5aec", aliases: ["brookhaven", "brookhaven rp", "bh"] },
  { id: "210851291", name: "Build A Boat For Treasure", hash: "9bac90e4f93b9360ad87e54c27b3faf9", aliases: ["build a boat for treasure", "build a boat", "buildaboat", "babft"] },
  { id: "10774649708", name: "Chop a Tree and Grow an Egg", hash: "defa4ce47156d2c79cb401d523905ab0", aliases: ["chop a tree and grow an egg", "chop a tree", "chop tree", "catgae"] },
  { id: "601130232", name: "Bee Swarm Simulator", hash: "0eb122eec1910c2c1836ced06fdcac92", aliases: ["bee swarm simulator", "bee swarm", "beeswarm", "bss"] },
  { id: "7018190066", name: "Dead Rails", hash: "223dd05fc3f90692f4fc0ee03832d4f0", aliases: ["dead rails", "deadrails", "dr"] },
  { id: "5569032992", name: "Dandy's World", hash: "fa949a4391c157293f4257144fceb1a6", aliases: ["dandys world", "dandy world", "dandysworld", "dw"] },
  { id: "4777817887", name: "Blade Ball", hash: "a2397e4731dc9ae3c648768b1c2bf3d1", aliases: ["blade ball", "bladeball", "bb"] },
  { id: "10774254581", name: "Find The Anomality", hash: "462911d6e87ce09323f34292b25c8510", aliases: ["find the anomality", "find the anomaly", "anomality", "anomaly", "fta"] },
  { id: "5750914919", name: "Fisch", hash: "fcf6eef078efc6d87f36513d8d69d23b", aliases: ["fisch", "fish"] },
  { id: "10776816185", name: "Road To Area 51", hash: "dd9985d1d3811de20a4ee05205b4e7ed", aliases: ["road to area 51", "area 51", "rta51"] },
  { id: "767752328", name: "SPTS", hash: "37446e877f424815c4e9d60f02581d42", aliases: ["spts", "super power training simulator", "spts origin"] },
  { id: "10775691788", name: "Throw An Egg Into Space", hash: "3802481748f4acaecb062aa398b53db7", aliases: ["throw an egg into space", "throw a egg into space", "throw an egg", "throw egg", "taeis"] },
  { id: "10773416193", name: "Voxel Wars", hash: "ec277d10a5eb60269766e42eb0cf8944", aliases: ["voxel wars", "voxelwars", "vw"] },
  { id: "10774244015", name: "KIT PVP FFA", hash: "22c61a66e931146e558ec84f14990d90", aliases: ["kit pvp ffa", "kit pvp", "kitpvp", "kitpvpffa"] },
  { id: "10777723704", name: "Unstable SMP FFA", hash: "bf9ecc7d03e9be14cf1979e27023895c", aliases: ["unstable smp ffa", "unstable smp", "unstablesmp"] },
  { id: "10771421858", name: "Dont Splash", hash: "f4c6ec591f7309269e5dcfacb5321458", aliases: ["dont splash", "don't splash", "dontsplash"] },
  { id: "2440500124", name: "Doors", hash: "f839738ede464d2a4178eea72fb74c2e", aliases: ["doors", "door"] },
  { id: "10267363348", name: "Drain The Lake", hash: "de43bfc461ae876eac9ea552b42c2366", aliases: ["drain the lake", "drainthelake", "dtl"] },
  { id: "9363735110", name: "Escape Tsunami for Brainrots", hash: "14b5c8454a9cbb0dd8ad854af7dce3de", aliases: ["escape tsunami for brainrots", "escape tsunami", "etfb"] },
  { id: "3647333358", name: "Evade", hash: "735480d6d74f8e806d39e0f4e1eaa50f", aliases: ["evade", "evadev2"] },
  { id: "10747719434", name: "Feed A Mosquito", hash: "0f91b7cffd7d493bd12ec45753eab854", aliases: ["feed a mosquito", "feed mosquito", "mosquito", "fam"] },
  { id: "2668101271", name: "Fling Things and People", hash: "adb885a36b5da762f930c0fce5631684", aliases: ["fling things and people", "fling things", "ftap"] },
  { id: "6331902150", name: "Forsaken", hash: "ff26bcb13fd453e9529353393d94c601", aliases: ["forsaken", "forsakenv2"] },
  { id: "7436755782", name: "Grow A Garden", hash: "22d16783ea1e341909c6a469ea349f59", aliases: ["grow a garden", "growagarden", "gag"] },
  { id: "10200395747", name: "Grow A Garden 2", hash: "7f322f36a31b70a058e88261335b267d", aliases: ["grow a garden 2", "growagarden2", "gag 2", "gag2"] },
  { id: "3508322461", name: "Jujutsu Shenanigans", hash: "c9fe506099779704f0bd7434ae8a2f88", aliases: ["jujutsu shenanigans", "jjs"] },
  { id: "9312646406", name: "Land or Die!", hash: "bee55ef88a963ab301440140f8c94b2d", aliases: ["land or die", "landordie", "lod"] },
  { id: "66654135", name: "Murder Mystery 2", hash: "a0396af0ba40e753437fc04876b2381c", aliases: ["murder mystery 2", "murder mystery", "mm2", "mm2v2"] },
  { id: "7219654364", name: "Murderers VS Sheriffs Duels", hash: "0ef31c360fab3abbeeb4b15f70d20914", aliases: ["murderers vs sheriffs duels", "murderers vs sheriffs", "mvs duels", "mvs dules", "mvs", "mvsd", "mvds"] },
  { id: "3717264063", name: "Nico's Nextbots", hash: "01263e5c5646761a2bfec11c97693e19", aliases: ["nicos nextbots", "nico nextbots", "nico nextbot", "niko nextbot", "nikos nextbots", "nicosnextbots"] },
  { id: "16680835", name: "Notoriety", hash: "9a1c4c9b649350d9c416f89b1b02004a", aliases: ["notoriety", "notoriety payday", "notority"] },
  { id: "10779178117", name: "OpenCraft", hash: "eb9f1b51d6ea49a01dd1cbc4402ae288", aliases: ["opencraft", "open craft", "opencraft smp"] },
  { id: "3317771874", name: "Pet Simulator 99", hash: "f25640e73c85bdf1d602edfd03ebf456", aliases: ["pet simulator 99", "pet sim 99", "petsim99", "petsim 99", "ps99"] },
  { id: "8316902627", name: "Plant vs Brainrot", hash: "b06c27756b6eeca2467084a8630d9694", aliases: ["plant vs brainrot", "plants vs brainrot", "plants vs brainrots", "plant vs brainrots", "pvb"] },
  { id: "73885730", name: "Prison Life", hash: "29e2b11d176eef5e02e1faa33e46c0f3", aliases: ["prison life", "prisonlife", "pl"] },
  { id: "6035872082", name: "Rivals", hash: "824aff2f7e56c7051ecc38b56f5851df", aliases: ["rivals", "rival"] },
  { id: "10773907070", name: "RoChess", hash: "8e4ce39722f830262670f50f448f717f", aliases: ["rochess", "ro chess"] },
  { id: "9534705677", name: "Sniper Arena", hash: "6cc9df2bd8e3a2b6930632ec4a478481", aliases: ["sniper arena", "sniperarena"] },
  { id: "10776692342", name: "Snipe For Animals", hash: "7f6db76b3cc2764e8155e1caf7e267c4", aliases: ["snipe for animals", "snipe animals", "sfa"] },
  { id: "7709344486", name: "Steal A Brainrot", hash: "85935aed5e001c9dee8a20db1a00c3a7", aliases: ["steal a brainrot", "steal brainrot", "stealabrainrot", "sab"] },
  { id: "10563114921", name: "Steal an Egg", hash: "a0960090aa01bcbc5bb5bd047caddcce", aliases: ["steal an egg", "steal a egg", "stealanegg", "sae"] },
  { id: "3808081382", name: "The Strongest Battlegrounds", hash: "dba685e6ef45e25009a6a8aa80b71478", aliases: ["the strongest battlegrounds", "strongest battlegrounds", "tsb", "tsbg"] },
  { id: "10775182046", name: "Throw a Seed", hash: "4911565d23545bb4ecf512fe338a97cc", aliases: ["throw a seed", "throw seed", "throwaseed", "tas"] },
  { id: "10766972131", name: "Throw Food For Animals", hash: "989d4421a66be02b5d7079a155490935", aliases: ["throw food for animals", "throw food", "tffa"] },
  { id: "4778845442", name: "Toilet Tower Defense", hash: "c8862141d28e2606c3f5132699c1d707", aliases: ["toilet tower defense", "toilet tower defence", "toilettowerdefense", "ttd"] },
  { id: "703124385", name: "Tower of Hell", hash: "bcd61e89eeb1ae99c17419b16004b718", aliases: ["tower of hell", "towerofhell", "toh"] },
  { id: "10777305926", name: "Untitled Monkey Game", hash: "9d9e5ac2b10506170301b04c97689fd5", aliases: ["untitled monkey game", "monkey game", "umg"] },
];

const sleep = (ms) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function compact(s) {
  return norm(s).replace(/\s+/g, "");
}

const BY_ID = new Map();
const BY_HASH = new Map();
const EXACT_NORM = new Map();
const EXACT_COMPACT = new Map();
const FUZZY_LIST = [];

for (const g of GAMES) {
  BY_ID.set(g.id, g);
  if (g.hash) BY_HASH.set(g.hash, g);
  const terms = new Set([g.name, ...(g.aliases || [])]);
  for (const term of terms) {
    const n = norm(term);
    const c = compact(term);
    if (n && !EXACT_NORM.has(n)) EXACT_NORM.set(n, g);
    if (c && !EXACT_COMPACT.has(c)) EXACT_COMPACT.set(c, g);
    if (c.length >= 4) FUZZY_LIST.push({ n, c, g });
  }
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ai = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ai === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

function sim(a, b) {
  const maxLen = Math.max(a.length, b.length);
  if (!maxLen) return 0;
  return 1 - levenshtein(a, b) / maxLen;
}

export function matchGame(raw) {
  const cleaned = String(raw || "")
    .replace(/\(\s*v?\d+(?:\.\d+)*\s*\)/gi, "")
    .replace(/\bv\d+(?:\.\d+)+\b/gi, "")
    .trim();
  if (!cleaned) return null;
  if (/^\d{1,20}$/.test(cleaned) && BY_ID.has(cleaned)) return BY_ID.get(cleaned);

  const n1 = norm(cleaned);
  const c1 = compact(cleaned);
  if (EXACT_NORM.has(n1)) return EXACT_NORM.get(n1);
  if (EXACT_COMPACT.has(c1)) return EXACT_COMPACT.get(c1);

  const stripped = n1.replace(/\b(?:script|scripts|update|changelog|v2|v3)\b/g, " ").replace(/\s+/g, " ").trim();
  const c2 = stripped.replace(/\s+/g, "");
  if (stripped && EXACT_NORM.has(stripped)) return EXACT_NORM.get(stripped);
  if (c2 && EXACT_COMPACT.has(c2)) return EXACT_COMPACT.get(c2);

  const qNorm = stripped || n1;
  const qCompact = c2 || c1;
  if (qCompact.length < 4) return null;

  let bestGame = null;
  let bestScore = 0;
  for (const item of FUZZY_LIST) {
    const score = Math.max(sim(qNorm, item.n), sim(qCompact, item.c));
    if (score > bestScore) {
      bestScore = score;
      bestGame = item.g;
    }
  }
  return bestScore >= 0.75 ? bestGame : null;
}

function extractBlocks(content) {
  const blocks = [];
  const re = /```([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    let raw = m[1].replace(/\r\n/g, "\n");
    const nl = raw.indexOf("\n");
    if (nl !== -1) {
      const first = raw.slice(0, nl).trim().toLowerCase();
      if (LANG_TAGS.has(first)) raw = raw.slice(nl + 1);
    }
    const trimmed = raw.trim();
    if (trimmed) blocks.push(trimmed);
  }
  return blocks;
}

function cleanChangeLines(lines) {
  const out = [];
  for (const raw of lines) {
    const line = raw.trim().replace(/^[-*•+]+\s+/, "").trim();
    if (!line || /^[-_=~]{3,}$/.test(line)) continue;
    out.push(line);
  }
  return out;
}

export function parseChangelogMessage(content) {
  if (!content || !content.includes("```")) return null;
  const blocks = extractBlocks(content);
  if (!blocks.length) return null;

  let headerIdx = -1;
  let gameRaw = "";
  let extraHeaderLines = [];

  for (let i = 0; i < blocks.length; i++) {
    const lines = blocks[i].split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const hm = lines[0].match(/^change\s*logs?\s*[:\-–—]?\s*(.+)$/i);
    if (hm && hm[1].trim()) {
      headerIdx = i;
      gameRaw = hm[1].trim();
      extraHeaderLines = lines.slice(1);
      break;
    }
  }
  if (headerIdx === -1) return null;

  const bodyLines = [...extraHeaderLines];
  for (let i = headerIdx + 1; i < blocks.length; i++) {
    bodyLines.push(...blocks[i].split("\n"));
  }
  const changes = cleanChangeLines(bodyLines);
  if (!changes.length) return null;

  return {
    gameRaw,
    changes,
    game: matchGame(gameRaw),
  };
}

function cmpSnowflake(a, b) {
  const sa = String(a || "");
  const sb = String(b || "");
  if (sa.length !== sb.length) return sa.length - sb.length;
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function fmtVerLabel(raw) {
  const t = String(raw || "").replace(/^[vV]/, "");
  if (t.includes(".")) return `v${t}`;
  const n = parseInt(t, 10);
  if (!Number.isFinite(n) || n < 1) return "v2.1";
  return `v${((20 + n) / 10).toFixed(1)}`;
}

function authorIcon(author) {
  if (!author || !author.id) return undefined;
  if (author.avatar) return `https://cdn.discordapp.com/avatars/${author.id}/${author.avatar}.png?size=64`;
  try {
    const idx = Number((BigInt(String(author.id)) >> 22n) % 6n);
    return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;
  } catch {
    return undefined;
  }
}

function formatChangesBlock(changes) {
  if (!Array.isArray(changes) || !changes.length) return "_No lines_";
  const shown = changes.slice(0, 12).map((c) => `- ${c}`);
  if (changes.length > 12) shown.push(`*+${changes.length - 12} more lines*`);
  return shown.join("\n").slice(0, 1800);
}

function buildAuditEmbed(ev, guildId, sourceChannelId) {
  const jumpUrl = guildId && sourceChannelId && ev.msgId
    ? `https://discord.com/channels/${guildId}/${sourceChannelId}/${ev.msgId}`
    : null;
  const author = ev.author || null;
  const authorName = author ? (author.global_name || author.username || "Unknown") : "Unknown";
  const authorTag = author && author.id ? `<@${author.id}> (${authorName})` : authorName;

  if (ev.type === "new") {
    const fields = [
      { name: "Posted By", value: authorTag, inline: true },
      { name: "Target Script", value: `**${ev.gameName}** (\`${ev.gameId}\`)`, inline: true },
      { name: "Version", value: `**${fmtVerLabel(ev.ver)}** (#${ev.ver})`, inline: true },
    ];
    if (jumpUrl) fields.push({ name: "Source Message", value: `[Jump to #update-logs](${jumpUrl})`, inline: false });
    return {
      color: COLOR_NEW,
      author: { name: `New Update Pushed by ${authorName}`, icon_url: authorIcon(author) },
      title: `${ev.gameName} ${fmtVerLabel(ev.ver)}`,
      description: formatChangesBlock(ev.changes),
      fields,
      footer: { text: `Message ID: ${ev.msgId}` },
      timestamp: ev.timestamp || new Date().toISOString(),
    };
  }

  if (ev.type === "edit") {
    const fields = [
      { name: "Posted By", value: authorTag, inline: true },
      { name: "Target Script", value: `**${ev.gameName}** (\`${ev.gameId}\`)`, inline: true },
      { name: "Version", value: `**${fmtVerLabel(ev.ver)}** (#${ev.ver})`, inline: true },
    ];
    if (ev.prevGameName && ev.prevGameName !== ev.gameName) {
      fields.push({ name: "Moved From", value: `${ev.prevGameName} (\`${ev.prevGameId}\`)`, inline: true });
    }
    if (jumpUrl) fields.push({ name: "Source Message", value: `[Jump to #update-logs](${jumpUrl})`, inline: false });
    return {
      color: COLOR_EDIT,
      author: { name: `Update Edited by ${authorName}`, icon_url: authorIcon(author) },
      title: `${ev.gameName} ${fmtVerLabel(ev.ver)} (Updated)`,
      description: formatChangesBlock(ev.changes),
      fields,
      footer: { text: `Message ID: ${ev.msgId}` },
      timestamp: ev.timestamp || new Date().toISOString(),
    };
  }

  if (ev.type === "delete") {
    return {
      color: COLOR_DEL,
      title: `Update Removed - ${ev.gameName} ${fmtVerLabel(ev.ver)}`,
      description: formatChangesBlock(ev.changes),
      fields: [
        { name: "Target Script", value: `**${ev.gameName}** (\`${ev.gameId}\`)`, inline: true },
        { name: "Version", value: `**${fmtVerLabel(ev.ver)}**`, inline: true },
        { name: "Reason", value: ev.reason || "Deleted in #update-logs", inline: true },
      ],
      footer: { text: `Message ID: ${ev.msgId}` },
      timestamp: new Date().toISOString(),
    };
  }

  const fields = [
    { name: "Posted By", value: authorTag, inline: true },
    { name: "Typed Game Name", value: `\`${String(ev.gameRaw || "").slice(0, 120)}\``, inline: true },
  ];
  if (jumpUrl) fields.push({ name: "Fix It", value: `[Jump to message and edit the game name](${jumpUrl})`, inline: false });
  return {
    color: COLOR_WARN,
    author: { name: `Unmatched Changelog by ${authorName}`, icon_url: authorIcon(author) },
    title: "Could Not Match Game Name",
    description: formatChangesBlock(ev.changes),
    fields,
    footer: { text: `Message ID: ${ev.msgId}` },
    timestamp: ev.timestamp || new Date().toISOString(),
  };
}

async function sendAuditLogs(env, events) {
  const token = (env.CHANGELOG_BOT_TOKEN || "").trim();
  const logChannelId = (env.CHANGELOG_LOG_CHANNEL_ID || "").trim();
  if (!token || !logChannelId || !events.length) return { sent: 0 };

  const guildId = (env.GUILD_ID || "").trim();
  const srcChannelId = (env.CHANGELOG_CHANNEL_ID || "").trim();
  const slice = events.slice(0, MAX_AUDIT_LOGS_PER_RUN);
  let sent = 0;

  for (let i = 0; i < slice.length; i += 5) {
    const embeds = slice.slice(i, i + 5).map((ev) => buildAuditEmbed(ev, guildId, srcChannelId));
    try {
      const r = await fetch(`${DISCORD}/channels/${logChannelId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bot ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ embeds }),
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) sent += embeds.length;
      if (r.status === 429 || r.status === 403 || r.status === 404) break;
      if (i + 5 < slice.length) await sleep(350);
    } catch {
      break;
    }
  }
  return { sent };
}

async function loadUnmatchedLogMap(env) {
  try {
    const row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'changelog_unmatched_logged'").first();
    if (row && typeof row.v === "string") {
      const parsed = JSON.parse(row.v);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch {}
  return {};
}

async function saveUnmatchedLogMap(env, map) {
  try {
    const keys = Object.keys(map).sort((a, b) => cmpSnowflake(b, a)).slice(0, 60);
    const trimmed = {};
    for (const k of keys) trimmed[k] = map[k];
    await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('changelog_unmatched_logged', ?)").bind(JSON.stringify(trimmed)).run();
  } catch {}
}

function hasMyReaction(msg, emojiName) {
  const list = msg && Array.isArray(msg.reactions) ? msg.reactions : [];
  return list.some((r) => r && r.me && r.emoji && r.emoji.name === emojiName);
}

function isRecentMessage(msg, nowMs) {
  const posted = Date.parse(msg.timestamp || "") || 0;
  const edited = Date.parse(msg.edited_timestamp || "") || 0;
  return Math.max(posted, edited) >= nowMs - REACT_WINDOW_MS;
}

async function setReaction(token, channelId, msgId, emojiEncoded, method = "PUT") {
  const r = await fetch(`${DISCORD}/channels/${channelId}/messages/${msgId}/reactions/${emojiEncoded}/@me`, {
    method,
    headers: { Authorization: `Bot ${token}` },
  });
  return r.status;
}

async function fetchFlowAuthVersions(env) {
  const key = (env.FLOWAUTH_API_KEY || "").trim();
  const map = new Map();
  if (!key) return { ok: false, map };

  const projectId = (env.FLOWAUTH_PROJECT_ID || "3470").trim();
  try {
    const r = await fetch(`${FLOWAUTH}/projects/${projectId}/games`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return { ok: false, map };
    const body = await r.json();
    const list = Array.isArray(body) ? body : (Array.isArray(body?.data) ? body.data : (Array.isArray(body?.games) ? body.games : []));
    const now = Date.now();
    const stmts = [];
    for (const s of list) {
      if (!s || !s.enabled || s.ui_lib) continue;
      const ver = Number(s.version_number) || 0;
      if (ver < 1) continue;
      let gameId = null;
      if (s.loader_hash && BY_HASH.has(s.loader_hash)) {
        gameId = BY_HASH.get(s.loader_hash).id;
      } else if (s.scope_type === "universal" || s.game_id === "*") {
        gameId = "0";
      } else if (s.game_id && BY_ID.has(String(s.game_id))) {
        gameId = String(s.game_id);
      } else {
        const matched = matchGame(s.name);
        if (matched) gameId = matched.id;
      }
      if (!gameId) continue;
      const prev = map.get(gameId) || 0;
      if (ver > prev) map.set(gameId, ver);
    }
    for (const [gameId, flowVer] of map.entries()) {
      stmts.push(
        env.DB.prepare(
          "INSERT INTO changelog_versions (game_id, flow_ver, updated_at) VALUES (?, ?, ?) ON CONFLICT(game_id) DO UPDATE SET flow_ver = excluded.flow_ver, updated_at = excluded.updated_at"
        ).bind(gameId, flowVer, now)
      );
    }
    if (stmts.length) await env.DB.batch(stmts);
    return { ok: true, map };
  } catch {
    return { ok: false, map };
  }
}

async function fetchDiscordMessages(token, channelId, maxPages) {
  const all = [];
  let before = "";
  let reachedEnd = false;

  for (let page = 0; page < maxPages; page++) {
    const qs = before ? `?limit=50&before=${before}` : "?limit=50";
    const r = await fetch(`${DISCORD}/channels/${channelId}/messages${qs}`, {
      headers: { Authorization: `Bot ${token}` },
      signal: AbortSignal.timeout(8000),
    });
    if (r.status === 429) return { ok: false, rateLimited: true, messages: all, reachedEnd: false };
    if (!r.ok) return { ok: false, status: r.status, messages: all, reachedEnd: false };
    const batch = await r.json();
    if (!Array.isArray(batch) || !batch.length) {
      reachedEnd = true;
      break;
    }
    all.push(...batch);
    if (batch.length < 50) {
      reachedEnd = true;
      break;
    }
    before = batch[batch.length - 1].id;
    if (page + 1 < maxPages) await sleep(200);
  }
  return { ok: true, messages: all, reachedEnd };
}

export async function purgeChangelogCache(gameIds) {
  if (typeof caches === "undefined" || !caches.default) return;
  try {
    const targets = gameIds ? [...gameIds] : GAMES.map((g) => g.id);
    const reqs = [new Request(`${CACHE_ORIGIN}/all`), ...targets.map((id) => new Request(`${CACHE_ORIGIN}/game/${id}`))];
    await Promise.all(reqs.map((r) => caches.default.delete(r)));
  } catch {}
}

async function purgeCache(gameIds) {
  return purgeChangelogCache(gameIds);
}

export async function syncChangelogs(env, opts = {}) {
  const token = (env.CHANGELOG_BOT_TOKEN || "").trim();
  const channelId = (env.CHANGELOG_CHANNEL_ID || "").trim();
  if (!token || !channelId) return { ok: false, reason: "not_configured" };

  let existingCount = 0;
  try {
    const row = await env.DB.prepare("SELECT COUNT(*) AS c FROM changelogs").first();
    existingCount = Number(row?.c || 0);
  } catch {
    return { ok: false, reason: "db_not_migrated" };
  }

  const flowRes = await fetchFlowAuthVersions(env);
  const flowMap = flowRes.map;
  if (!flowRes.ok) {
    try {
      const { results } = await env.DB.prepare("SELECT game_id, flow_ver FROM changelog_versions").all();
      for (const r of results || []) {
        if (r && r.game_id && r.flow_ver) flowMap.set(String(r.game_id), Number(r.flow_ver));
      }
    } catch {}
  }

  const maxPages = opts.pages || (existingCount === 0 ? 3 : 1);
  const fetched = await fetchDiscordMessages(token, channelId, maxPages);
  if (!fetched.ok) {
    return { ok: false, reason: fetched.rateLimited ? "discord_429" : `discord_${fetched.status || "err"}` };
  }

  const messages = fetched.messages;
  if (!messages.length) return { ok: true, fetched: 0, matched: 0, unmatched: 0, upserted: 0, removed: 0, flowauthSynced: flowRes.ok };

  const existingByMsg = new Map();
  const maxVerByGame = new Map();
  const existingGames = new Set();
  const { results: existingRows } = await env.DB.prepare("SELECT msg_id, game_id, game_name, ver, changes, ts FROM changelogs").all();
  for (const r of existingRows || []) {
    existingByMsg.set(String(r.msg_id), r);
    existingGames.add(String(r.game_id));
    const n = parseInt(String(r.ver || "0"), 10);
    if (Number.isFinite(n) && n > (maxVerByGame.get(String(r.game_id)) || 0)) {
      maxVerByGame.set(String(r.game_id), n);
    }
  }

  const isBackfill = existingCount === 0;
  const unmatchedLogged = await loadUnmatchedLogMap(env);
  let unmatchedDirty = false;
  const auditEvents = [];

  const ordered = [...messages].reverse();
  const parsedItems = ordered.map((msg) => ({ msg, parsed: parseChangelogMessage(msg.content || "") }));

  const backfillCounts = new Map();
  for (const { msg, parsed } of parsedItems) {
    if (!parsed || !parsed.game) continue;
    const gid = parsed.game.id;
    if (!existingGames.has(gid) && !existingByMsg.has(msg.id)) {
      backfillCounts.set(gid, (backfillCounts.get(gid) || 0) + 1);
    }
  }
  const backfillIndex = new Map();

  const nowMs = Date.now();
  const validIds = new Set();
  const deletedIds = new Set();
  const touchedGames = new Set();
  const dbStmts = [];
  let matched = 0;
  let unmatched = 0;
  let upserted = 0;
  let removed = 0;
  let reactionCalls = 0;

  for (const { msg, parsed } of parsedItems) {
    if (!parsed) continue;
    const recent = opts.reactAll || isRecentMessage(msg, nowMs);

    if (!parsed.game) {
      unmatched++;
      const prev = existingByMsg.get(msg.id);
      if (prev) {
        dbStmts.push(env.DB.prepare("DELETE FROM changelogs WHERE msg_id = ?").bind(msg.id));
        deletedIds.add(String(msg.id));
        touchedGames.add(String(prev.game_id));
        removed++;
        if (!isBackfill) {
          auditEvents.push({
            type: "delete",
            msgId: msg.id,
            gameId: String(prev.game_id),
            gameName: String(prev.game_name || ""),
            ver: String(prev.ver || "1"),
            changes: parseChangesSafe(prev.changes),
            reason: "Edited to an unknown game name",
          });
        }
      }
      const sig = String(msg.edited_timestamp || msg.timestamp || "1");
      if (!isBackfill && recent && unmatchedLogged[msg.id] !== sig) {
        unmatchedLogged[msg.id] = sig;
        unmatchedDirty = true;
        auditEvents.push({
          type: "unmatched",
          msgId: msg.id,
          author: msg.author || null,
          gameRaw: parsed.gameRaw,
          changes: parsed.changes,
          timestamp: msg.edited_timestamp || msg.timestamp,
        });
      }
      if (recent && reactionCalls < MAX_REACTIONS_PER_RUN) {
        if (hasMyReaction(msg, "✅")) {
          if (reactionCalls > 0) await sleep(300);
          await setReaction(token, channelId, msg.id, CHECK_EMOJI, "DELETE").catch(() => {});
          reactionCalls++;
        }
        if (!hasMyReaction(msg, "❓") && reactionCalls < MAX_REACTIONS_PER_RUN) {
          if (reactionCalls > 0) await sleep(300);
          const st = await setReaction(token, channelId, msg.id, QUESTION_EMOJI, "PUT").catch(() => 0);
          reactionCalls++;
          if (st === 429) reactionCalls = MAX_REACTIONS_PER_RUN;
        }
      }
      continue;
    }

    matched++;
    validIds.add(msg.id);
    if (unmatchedLogged[msg.id]) {
      delete unmatchedLogged[msg.id];
      unmatchedDirty = true;
    }
    const gid = parsed.game.id;
    const tsMs = Date.parse(msg.timestamp || "") || nowMs;
    const tsSec = Math.floor(tsMs / 1000);
    const dateStr = new Date(tsMs).toISOString().slice(0, 10);
    const changesJson = JSON.stringify(parsed.changes);

    const prev = existingByMsg.get(msg.id);
    let verStr;
    if (prev && String(prev.game_id) === gid) {
      verStr = String(prev.ver);
    } else if (!existingGames.has(gid)) {
      const totalNew = backfillCounts.get(gid) || 1;
      const idx = backfillIndex.get(gid) || 0;
      backfillIndex.set(gid, idx + 1);
      const flowVer = flowMap.get(gid) || 0;
      const vNum = flowVer >= totalNew ? flowVer - totalNew + idx + 1 : idx + 1;
      verStr = String(vNum);
      if (vNum > (maxVerByGame.get(gid) || 0)) maxVerByGame.set(gid, vNum);
    } else {
      const curMax = maxVerByGame.get(gid) || 0;
      const flowVer = flowMap.get(gid) || 0;
      const vNum = flowVer > curMax ? flowVer : curMax + 1;
      verStr = String(vNum);
      maxVerByGame.set(gid, vNum);
    }

    const changed = !prev || String(prev.game_id) !== gid || String(prev.changes) !== changesJson || String(prev.ver) !== verStr;
    if (changed) {
      dbStmts.push(
        env.DB.prepare(
          "INSERT INTO changelogs (msg_id, game_id, game_name, ver, date, ts, changes, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(msg_id) DO UPDATE SET game_id = excluded.game_id, game_name = excluded.game_name, ver = excluded.ver, date = excluded.date, ts = excluded.ts, changes = excluded.changes, updated_at = excluded.updated_at"
        ).bind(msg.id, gid, parsed.game.name, verStr, dateStr, tsSec, changesJson, nowMs)
      );
      if (prev && String(prev.game_id) !== gid) touchedGames.add(String(prev.game_id));
      touchedGames.add(gid);
      upserted++;
      if (!isBackfill) {
        auditEvents.push({
          type: prev ? "edit" : "new",
          msgId: msg.id,
          author: msg.author || null,
          gameId: gid,
          gameName: parsed.game.name,
          prevGameId: prev ? String(prev.game_id) : null,
          prevGameName: prev ? String(prev.game_name || "") : null,
          ver: verStr,
          changes: parsed.changes,
          timestamp: msg.edited_timestamp || msg.timestamp,
        });
      }
    }

    if (recent && reactionCalls < MAX_REACTIONS_PER_RUN) {
      if (hasMyReaction(msg, "❓")) {
        if (reactionCalls > 0) await sleep(300);
        await setReaction(token, channelId, msg.id, QUESTION_EMOJI, "DELETE").catch(() => {});
        reactionCalls++;
      }
      if (!hasMyReaction(msg, "✅") && reactionCalls < MAX_REACTIONS_PER_RUN) {
        if (reactionCalls > 0) await sleep(300);
        const st = await setReaction(token, channelId, msg.id, CHECK_EMOJI, "PUT").catch(() => 0);
        reactionCalls++;
        if (st === 429) reactionCalls = MAX_REACTIONS_PER_RUN;
      }
    }
  }

  const oldestId = String(ordered[0].id || "");
  for (const r of existingRows || []) {
    const id = String(r.msg_id);
    if (deletedIds.has(id) || validIds.has(id)) continue;
    if (fetched.reachedEnd || cmpSnowflake(id, oldestId) >= 0) {
      dbStmts.push(env.DB.prepare("DELETE FROM changelogs WHERE msg_id = ?").bind(id));
      touchedGames.add(String(r.game_id));
      removed++;
      if (!isBackfill) {
        auditEvents.push({
          type: "delete",
          msgId: id,
          gameId: String(r.game_id),
          gameName: String(r.game_name || ""),
          ver: String(r.ver || "1"),
          changes: parseChangesSafe(r.changes),
          reason: "Deleted in #update-logs",
        });
      }
    }
  }

  for (let i = 0; i < dbStmts.length; i += 50) {
    await env.DB.batch(dbStmts.slice(i, i + 50));
  }
  if (unmatchedDirty) await saveUnmatchedLogMap(env, unmatchedLogged);

  let auditSent = 0;
  if (auditEvents.length) {
    const auditRes = await sendAuditLogs(env, auditEvents);
    auditSent = auditRes.sent;
  }

  if (touchedGames.size || flowRes.ok) {
    if (flowRes.ok) {
      for (const gid of flowMap.keys()) touchedGames.add(gid);
    }
    await purgeCache(touchedGames);
  }

  return {
    ok: true,
    fetched: messages.length,
    matched,
    unmatched,
    upserted,
    removed,
    auditSent,
    flowauthSynced: flowRes.ok,
  };
}

function parseChangesSafe(raw) {
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export async function handleChangelogs(req, env, url, json) {
  const path = url.pathname.replace(/\/+$/, "");

  if (req.method === "POST" && (path === "/api/changelogs/sync" || path === "/changelogs/sync")) {
    const expected = (env.CHANGELOG_SYNC_KEY || env.STATS_API_KEY || "").trim();
    const provided = (req.headers.get("X-Admin-Key") || req.headers.get("X-Stats-Key") || "").trim();
    if (!expected || provided !== expected) return json({ error: "unauthorized" }, 401);
    const pages = Math.min(5, Math.max(1, Number(url.searchParams.get("pages")) || 0)) || undefined;
    const summary = await syncChangelogs(env, { manual: true, pages });
    return json(summary, summary.ok ? 200 : 500);
  }

  if (req.method === "POST" && (path === "/api/changelogs/test-log" || path === "/changelogs/test-log")) {
    const expected = (env.CHANGELOG_SYNC_KEY || env.STATS_API_KEY || "").trim();
    const provided = (req.headers.get("X-Admin-Key") || req.headers.get("X-Stats-Key") || "").trim();
    if (!expected || provided !== expected) return json({ error: "unauthorized" }, 401);
    const token = (env.CHANGELOG_BOT_TOKEN || "").trim();
    const logCh = (env.CHANGELOG_LOG_CHANNEL_ID || "").trim();
    if (!token || !logCh) return json({ ok: false, error: "not_configured" }, 503);
    const r = await fetch(`${DISCORD}/channels/${logCh}/messages`, {
      method: "POST",
      headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [{
          color: COLOR_NEW,
          title: "Moondiety Changelog Audit Log Connected",
          description: "New updates, edits, deletions, and unmatched game names from `#update-logs` will be logged here automatically every 5 minutes.",
          footer: { text: "api.moondiety.com" },
          timestamp: new Date().toISOString(),
        }],
      }),
    });
    const detail = r.ok ? null : await r.text().catch(() => "");
    return json({ ok: r.ok, status: r.status, detail }, r.ok ? 200 : 502);
  }

  if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);

  if (path === "/changelogs" || path === "/api/changelogs") {
    const cacheKey = new Request(`${CACHE_ORIGIN}/all`);
    try {
      if (typeof caches !== "undefined" && caches.default) {
        const hit = await caches.default.match(cacheKey);
        if (hit) return json(await hit.json(), 200, "public, max-age=60");
      }
    } catch {}

    let rows = [];
    try {
      const res = await env.DB.prepare(
        "SELECT msg_id, game_id, game_name, ver, date, ts, changes FROM changelogs ORDER BY ts DESC, LENGTH(msg_id) DESC, msg_id DESC LIMIT 30"
      ).all();
      rows = res && res.results ? res.results : [];
    } catch {
      return json({ ok: true, entries: [] }, 200, "public, max-age=30");
    }

    const payload = {
      ok: true,
      entries: rows.map((r) => ({
        id: String(r.msg_id),
        gameId: String(r.game_id),
        game: String(r.game_name || ""),
        ver: String(r.ver || "1"),
        date: String(r.date || ""),
        ts: Number(r.ts || 0),
        changes: parseChangesSafe(r.changes),
      })),
    };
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

  const m = path.match(/^\/(?:api\/)?changelogs\/(\d{1,20})$/);
  if (!m) return json({ error: "not found" }, 404);

  const gameId = m[1];
  const cacheKey = new Request(`${CACHE_ORIGIN}/game/${gameId}`);
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const hit = await caches.default.match(cacheKey);
      if (hit) return json(await hit.json(), 200, "public, max-age=60");
    }
  } catch {}

  let rows = [];
  let flowVer = 0;
  let statusBanner = null;
  try {
    const [entriesRes, verRow, banner] = await Promise.all([
      env.DB.prepare(
        "SELECT msg_id, game_name, ver, date, ts, changes FROM changelogs WHERE game_id = ? ORDER BY ts DESC, LENGTH(msg_id) DESC, msg_id DESC LIMIT 15"
      ).bind(gameId).all(),
      env.DB.prepare("SELECT flow_ver FROM changelog_versions WHERE game_id = ?").bind(gameId).first(),
      getActiveBanner(env, gameId),
    ]);
    rows = entriesRes && entriesRes.results ? entriesRes.results : [];
    flowVer = Number(verRow?.flow_ver || 0);
    statusBanner = banner;
  } catch {
    const known = BY_ID.get(gameId);
    return json({ gameId, game: known ? known.name : "", latestVer: "", latestId: "", entries: [], on: ENABLED_UI_FEATURES }, 200, "public, max-age=30");
  }

  const known = BY_ID.get(gameId);
  const entries = rows.map((r) => ({
    id: String(r.msg_id),
    ver: String(r.ver || "1"),
    date: String(r.date || ""),
    ts: Number(r.ts || 0),
    changes: parseChangesSafe(r.changes),
  }));

  const topEntryVer = entries.length ? parseInt(entries[0].ver, 10) || 0 : 0;
  const bestVer = Math.max(topEntryVer, flowVer);
  const payload = {
    gameId,
    game: (rows[0] && rows[0].game_name) || (known && known.name) || "",
    latestVer: bestVer > 0 ? String(bestVer) : (entries[0] ? entries[0].ver : ""),
    latestId: entries.length ? entries[0].id : "",
    entries,
    on: ENABLED_UI_FEATURES,
  };
  if (statusBanner) payload.status = statusBanner;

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
