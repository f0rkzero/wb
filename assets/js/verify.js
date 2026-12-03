(() => {
  const API = "https://api.moondiety.com";
  const MAX = 8;
  const page = document.body.dataset.page;
  const byId = (id) => document.getElementById(id);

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

  const link = (href, cls, icon, text) => {
    const a = el("a", cls);
    a.href = href;
    a.appendChild(el("i", icon));
    a.append(" " + text);
    return a;
  };

  const setCard = (card, icon, cls, title, text, acts) => {
    card.textContent = "";
    const ic = el("div", "vicon vicon-lg " + cls);
    ic.appendChild(el("i", icon));
    card.append(ic, el("h1", "vtitle-sm", title), el("p", "vsub", text));
    if (acts) card.appendChild(acts);
  };

  const initVerify = () => {
    const hwid = new URLSearchParams(location.search).get("hwid");
    const btn = byId("signin");
    const msg = byId("vmsg");
    const chip = byId("vdevchip");
    const fb = byId("vfallback");
    const steps = byId("vsteps-row");
    if (!hwid || !/^[A-Za-z0-9:_-]{8,200}$/.test(hwid)) {
      msg.textContent = "Open this page from the Moondiety popup in Roblox";
      msg.hidden = false;
      fb.hidden = false;
      if (steps) steps.hidden = true;
      return;
    }
    chip.textContent = "Device: " + mask(hwid);
    chip.hidden = false;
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
    const ic = byId("vicon");
    ic.className = "vicon vicon-lg bad";
    ic.textContent = "";
    ic.appendChild(el("i", t[1]));
    byId("vtitle").textContent = "Not verified yet";
    byId("vsub").textContent = t[0];
    const steps = byId("vsteps");
    if (steps) steps.hidden = true;
    const main = byId("vmain");
    if (err !== "full" && main) main.remove();
  };

  const avatarUrl = (u) => {
    const a = u.avatar_url || u.avatarUrl || u.avatar;
    if (!a) return "/media/logo.png";
    if (/^https?:\/\//.test(a)) return a;
    if (u.id || u.discordId) return "https://cdn.discordapp.com/avatars/" + (u.id || u.discordId) + "/" + a + ".png?size=128";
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
    byId("devstat").textContent = left + " / " + MAX;
    const bar = byId("devbar");
    if (bar) bar.style.width = Math.min(100, Math.round((left / MAX) * 100)) + "%";
    if (!left) devs.appendChild(el("p", "vempty", "No devices linked."));
  };

  const deviceRow = (d, count, devs) => {
    const hwid = d.hwid || "";
    const row = el("div", "vdev");
    const left = el("div", "vdev-left");
    const ic = el("span", "vdev-ic");
    ic.appendChild(el("i", "fas fa-laptop"));
    const info = el("div", "vdev-info");
    const linked = d.linked_at || d.linkedAt || d.created_at || d.createdAt;
    const used = d.lastSeen || d.last_used || d.last_used_at || d.lastUsed || d.last_seen;
    info.append(
      el("div", "vdev-id", mask(hwid)),
      el("div", "vdev-meta", "Linked " + ago(linked) + " · Last used " + ago(used))
    );
    left.append(ic, info);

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
    row.append(left, act);
    return row;
  };

  const logout = async () => {
    try {
      await fetch(API + "/auth/logout", { method: "POST", credentials: "include" });
    } catch (e) {}
    location.reload();
  };

  const showUser = (card, u) => {
    const devices = Array.isArray(u.devices) ? u.devices : [];
    const since = toMs(u.verified_at || u.verifiedAt || u.created_at || u.createdAt);
    const days = since ? Math.max(0, Math.floor((Date.now() - since) / 86400000)) : 0;

    const banner = el("section", "glass vd-banner");
    const prof = el("div", "vd-prof");
    const av = el("img", "vavatar");
    av.src = avatarUrl(u);
    av.alt = "";
    av.width = 60;
    av.height = 60;
    av.onerror = () => { av.onerror = null; av.src = "/media/logo.png"; };
    const who = el("div");
    who.appendChild(el("div", "vname", u.username || u.name || u.global_name || "Discord user"));
    const badge = el("span", "vbadge");
    badge.appendChild(el("i", "fas fa-circle-check"));
    badge.append(" Verified");
    who.appendChild(badge);
    prof.append(av, who);

    const lb = el("button", "vcta-sec vlogout-btn");
    lb.type = "button";
    lb.appendChild(el("i", "fas fa-right-from-bracket"));
    lb.append(" Log out");
    lb.onclick = logout;
    banner.append(prof, lb);

    const stats = el("section", "vd-stats");
    const s1 = el("div", "glass vstat");
    s1.append(el("b", "", String(days)), el("span", "", "Days verified"));
    const s2 = el("div", "glass vstat");
    const n2 = el("b", "", devices.length + " / " + MAX);
    n2.id = "devstat";
    s2.append(n2, el("span", "", "Devices linked"));
    const s3 = el("div", "glass vstat");
    const soon = el("span", "vsoon", "Coming soon");
    soon.style.alignSelf = "flex-start";
    soon.style.marginBottom = "4px";
    s3.append(soon, el("span", "", "Cloud Configs"));
    stats.append(s1, s2, s3);

    const grid = el("div", "vd-grid");
    const box = el("section", "glass vbox");
    const head = el("div", "vhead2");
    const count = el("span", "vcount", devices.length + " of " + MAX);
    head.append(el("h2", "", "Linked devices"), count);
    const bar = el("div", "vbar");
    const fill = el("div", "vbar-fill");
    fill.id = "devbar";
    fill.style.width = Math.min(100, Math.round((devices.length / MAX) * 100)) + "%";
    bar.appendChild(fill);
    const devs = el("div");
    box.append(head, bar, devs);
    if (!devices.length) devs.appendChild(el("p", "vempty", "No devices linked."));
    for (const d of devices) devs.appendChild(deviceRow(d, count, devs));

    const side = el("aside", "vside");
    const cloud = el("section", "glass vinfo-card vaccent-card");
    const ctop = el("div", "vinfo-top");
    ctop.append(el("h3", "", "Cloud Configs"), el("span", "vsoon", "Coming soon"));
    cloud.append(ctop, el("p", "", "Save your settings online and use them on any device."));

    const stay = el("section", "glass vinfo-card");
    stay.append(
      el("h3", "", "Stay Verified"),
      el("p", "", "Link up to 8 devices to this Discord account. If you leave our Discord, you will get auto unverified.")
    );
    const dlink = link("https://discord.gg/moondiety", "vcta-sec", "fab fa-discord", "Open Discord");
    dlink.target = "_blank";
    dlink.rel = "noopener";
    stay.appendChild(dlink);

    side.append(cloud, stay);
    grid.append(box, side);
    card.replaceWith(banner, stats, grid);
  };

  const initDash = async () => {
    const card = byId("dash");
    const fail = () => {
      const a = el("div", "vacts-row");
      const b = el("button", "vcta-sec", "Try again");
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
      const a = el("div", "vacts-row");
      a.append(
        link("/", "vcta-sec", "fas fa-house", "Back to Home"),
        link("https://discord.gg/moondiety", "vcta", "fab fa-discord", "Join our Discord")
      );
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
})();
