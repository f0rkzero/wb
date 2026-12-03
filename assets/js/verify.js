const API = "https://api.moondiety.com";
const MAX = 8;
const page = document.body.dataset.page;
const $ = (id) => document.getElementById(id);

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

const toMs = (v) => {
  if (v === undefined || v === null || v === "") return 0;
  if (typeof v === "number") return v < 1e12 ? v * 1000 : v;
  if (/^\d+$/.test(v)) return toMs(Number(v));
  const t = Date.parse(v);
  return isNaN(t) ? 0 : t;
};

const ago = (v) => {
  const ms = toMs(v);
  if (!ms) return "never";
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return "just now";
  const units = [["minute", 60], ["hour", 3600], ["day", 86400], ["month", 2592000], ["year", 31536000]];
  let out = "just now";
  for (const [name, size] of units) {
    if (s < size) break;
    const n = Math.floor(s / size);
    out = n + " " + name + (n === 1 ? "" : "s") + " ago";
  }
  return out;
};

const mask = (h) => (h.length > 10 ? h.slice(0, 6) + "..." + h.slice(-4) : h);

const setCard = (card, icon, cls, title, text, acts) => {
  card.textContent = "";
  const ic = el("div", "vicon " + cls);
  ic.appendChild(el("i", icon));
  card.append(ic, el("h1", "vtitle", title), el("p", "vsub", text));
  if (acts) card.appendChild(acts);
};

const link = (href, cls, icon, text) => {
  const a = el("a", "btn-lg " + cls + " vbtn");
  a.href = href;
  a.appendChild(el("i", icon));
  a.append(" " + text);
  return a;
};

const initVerify = () => {
  const hwid = new URLSearchParams(location.search).get("hwid");
  const btn = $("signin");
  const msg = $("vmsg");
  if (!hwid || !/^[A-Za-z0-9:_-]{8,200}$/.test(hwid)) {
    msg.textContent = "Open this page from the Moondiety popup in Roblox";
    msg.hidden = false;
    $("vsub").hidden = true;
    return;
  }
  btn.href = API + "/auth/login?hwid=" + encodeURIComponent(hwid);
  btn.hidden = false;
};

const initVerified = () => {
  const err = new URLSearchParams(location.search).get("error");
  if (!err) return;
  const texts = {
    full: ["You already linked 8 devices. Remove one on your dashboard, then try again.", "fas fa-link-slash"],
    denied: ["You did not allow Discord. Try again from the popup.", "fas fa-xmark"],
    busy: ["Discord is busy. Wait a few seconds and try again.", "fas fa-hourglass-half"],
    bad: ["That link did not work. Copy a new one from the popup in Roblox.", "fas fa-link-slash"]
  };
  const t = texts[err] || texts.bad;
  const ic = $("vicon");
  ic.className = "vicon bad";
  ic.textContent = "";
  ic.appendChild(el("i", t[1]));
  $("vtitle").textContent = "Not verified yet";
  $("vsub").textContent = t[0];
  const main = $("vmain");
  if (err === "full") return;
  main.remove();
  $("vacts").appendChild(link("https://discord.gg/moondiety", "btn-secondary", "fab fa-discord", "Join our Discord"));
};

const avatarUrl = (u) => {
  const a = u.avatar_url || u.avatarUrl || u.avatar;
  if (!a) return "/media/logo.png";
  if (/^https?:\/\//.test(a)) return a;
  if (u.id) return "https://cdn.discordapp.com/avatars/" + u.id + "/" + a + ".png?size=128";
  return "/media/logo.png";
};

const doUnlink = async (row, hwid, count, devs, yes, no) => {
  yes.disabled = true;
  no.disabled = true;
  let ok = false;
  try {
    const r = await fetch(API + "/api/devices/unlink", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hwid })
    });
    ok = r.ok;
  } catch (e) {}
  if (!ok) {
    yes.disabled = false;
    no.disabled = false;
    if (!row.nextElementSibling || !row.nextElementSibling.classList.contains("verr")) {
      row.after(el("p", "verr", "Could not unlink. Try again in a minute."));
    }
    return;
  }
  row.remove();
  const left = devs.querySelectorAll(".vdev").length;
  count.textContent = left + " of " + MAX;
  $("devstat").textContent = left;
  if (!left) devs.appendChild(el("p", "vempty", "No devices linked."));
};

const deviceRow = (d, count, devs) => {
  const hwid = d.hwid || "";
  const row = el("div", "vdev");
  const info = el("div", "vdev-info");
  const linked = d.linked_at || d.linkedAt || d.created_at || d.createdAt;
  const used = d.lastSeen || d.last_used || d.last_used_at || d.lastUsed || d.last_seen;
  info.append(
    el("div", "vdev-id", mask(hwid)),
    el("div", "vdev-meta", "Linked " + ago(linked)),
    el("div", "vdev-meta", "Last used " + ago(used))
  );
  const act = el("div", "vdev-act");
  const btn = el("button", "vsmall", "Unlink");
  btn.type = "button";
  const ask = () => {
    const yes = el("button", "vsmall danger", "Yes");
    const no = el("button", "vsmall", "No");
    yes.type = "button";
    no.type = "button";
    no.onclick = () => {
      act.textContent = "";
      act.appendChild(btn);
    };
    yes.onclick = () => doUnlink(row, hwid, count, devs, yes, no);
    act.textContent = "";
    act.append(el("span", "vsure", "Sure?"), yes, no);
  };
  btn.onclick = ask;
  act.appendChild(btn);
  row.append(info, act);
  return row;
};
const logout = async () => {
  try {
    await fetch(API + "/auth/logout", { method: "POST", credentials: "include" });
  } catch (e) {}
  location.reload();
};

const showUser = (card, u) => {
  const wrap = card.parentElement;
  const devices = Array.isArray(u.devices) ? u.devices : [];
  const since = toMs(u.verified_at || u.verifiedAt || u.created_at || u.createdAt);
  const days = since ? Math.max(0, Math.floor((Date.now() - since) / 86400000)) : 0;

  const prof = el("section", "glass vprofile");
  const av = el("img", "vavatar");
  av.src = avatarUrl(u);
  av.alt = "";
  av.width = 56;
  av.height = 56;
  av.onerror = () => { av.onerror = null; av.src = "/media/logo.png"; };
  const who = el("div");
  who.appendChild(el("div", "vname", u.username || u.name || u.global_name || "Discord user"));
  const badge = el("span", "vbadge");
  badge.appendChild(el("i", "fas fa-circle-check"));
  badge.append(" Verified");
  who.appendChild(badge);
  prof.append(av, who);

  const stats = el("section", "vstats");
  const s1 = el("div", "glass vstat");
  s1.append(el("b", "", String(days)), el("span", "", "Days verified"));
  const s2 = el("div", "glass vstat");
  const n2 = el("b", "", String(devices.length));
  n2.id = "devstat";
  s2.append(n2, el("span", "", "Devices linked"));
  stats.append(s1, s2);

  const box = el("section", "glass vbox");
  const head = el("div", "vhead2");
  const count = el("span", "vcount", devices.length + " of " + MAX);
  head.append(el("h2", "", "Linked devices"), count);
  const devs = el("div");
  box.append(head, devs);
  if (!devices.length) devs.appendChild(el("p", "vempty", "No devices linked."));
  for (const d of devices) devs.appendChild(deviceRow(d, count, devs));

  const cloud = el("section", "glass vbox");
  cloud.append(el("h2", "", "Cloud Configs"), el("p", "", "Save your settings online and use them on any device."), el("span", "vsoon", "Coming soon"));

  const out = el("div", "vlogout");
  const lb = el("button", "btn-lg btn-secondary", "Log out");
  lb.type = "button";
  lb.onclick = logout;
  out.appendChild(lb);

  card.replaceWith(prof, stats, box, cloud, out);
};

const initDash = async () => {
  const card = $("dash");
  const fail = () => {
    const a = el("div", "vacts");
    const b = el("button", "btn-lg btn-secondary vbtn", "Try again");
    b.type = "button";
    b.onclick = () => location.reload();
    a.appendChild(b);
    setCard(card, "fas fa-triangle-exclamation", "bad", "Something went wrong", "Could not load. Try again in a minute.", a);
  };
  let r;
  try {
    r = await fetch(API + "/api/me", { credentials: "include" });
  } catch (e) {
    return fail();
  }
  if (r.status === 401) {
    const a = el("div", "vacts");
    a.appendChild(link("https://discord.gg/moondiety", "btn-primary", "fab fa-discord", "Join our Discord"));
    setCard(card, "fab fa-discord", "", "Sign in with Discord", "Open the verify link from the Moondiety popup in Roblox first. Then come back here.", a);
    return;
  }
  if (!r.ok) return fail();
  let u;
  try {
    u = await r.json();
  } catch (e) {
    return fail();
  }
  showUser(card, u.user || u);
};

if (page === "verify") initVerify();
if (page === "verified") initVerified();
if (page === "dashboard") initDash();
