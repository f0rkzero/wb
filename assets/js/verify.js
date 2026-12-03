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

  const makeBar = (label, tagText, tagCls) => {
    const bar = el("div", "vshell-bar");
    const brand = el("div", "vshell-brand");
    const img = el("img");
    img.src = "/media/logo.png";
    img.alt = "";
    img.width = 16;
    img.height = 16;
    brand.append(img, el("span", "", label));
    bar.appendChild(brand);
    if (tagText) bar.appendChild(el("span", "vbartag " + (tagCls || ""), tagText));
    return bar;
  };

  const setCard = (card, tagText, tagCls, icon, cls, title, text, acts) => {
    card.textContent = "";
    const body = el("div", "vresult-body");
    const ic = el("div", "vring " + cls);
    ic.appendChild(el("i", icon));
    body.append(ic, el("h1", "vtitle-sm", title), el("p", "vsub", text));
    if (acts) body.appendChild(acts);
    card.append(makeBar("MOONDIETY DASHBOARD", tagText, tagCls), body);
  };

  const bindGlow = () => {
    document.addEventListener("mousemove", (e) => {
      const sh = e.target.closest && e.target.closest(".vshell");
      if (!sh) return;
      const r = sh.getBoundingClientRect();
      sh.style.setProperty("--mx", (e.clientX - r.left) + "px");
      sh.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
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
    const tag = byId("vbar-tag");
    if (tag) {
      tag.className = "vbartag bad";
      tag.textContent = "ACTION NEEDED";
    }
    const ic = byId("vicon");
    ic.className = "vring bad";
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
    count.textContent = left + " of " + MAX + " slots";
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
    const uid = u.discordId || u.id || "";

    const shell = el("section", "vshell");
    shell.appendChild(makeBar("MOONDIETY DASHBOARD", "VERIFIED", "good"));

    const head = el("div", "vd-head");
    const prof = el("div", "vd-prof");
    const avWrap = el("div", "vavatar-wrap");
    const av = el("img", "vavatar");
    av.src = avatarUrl(u);
    av.alt = "";
    av.width = 58;
    av.height = 58;
    av.onerror = () => { av.onerror = null; av.src = "/media/logo.png"; };
    avWrap.append(av, el("span", "vavatar-dot"));

    const who = el("div");
    who.appendChild(el("div", "vname", u.username || u.name || u.global_name || "Discord user"));
    const meta = el("div", "vd-meta");
    if (uid) meta.appendChild(el("span", "vd-uid", "@" + uid));
    const badge = el("span", "vbadge");
    badge.appendChild(el("i", "fas fa-circle-check"));
    badge.append(" Verified");
    meta.appendChild(badge);
    who.appendChild(meta);
    prof.append(avWrap, who);

    const acts = el("div", "vd-actions");
    const dl = link("https://discord.gg/moondiety", "vcta-sec", "fab fa-discord", "Open Discord");
    dl.target = "_blank";
    dl.rel = "noopener";
    const lb = el("button", "vcta-sec");
    lb.type = "button";
    lb.appendChild(el("i", "fas fa-right-from-bracket"));
    lb.append(" Log out");
    lb.onclick = logout;
    acts.append(dl, lb);
    head.append(prof, acts);

    const metrics = el("div", "vd-metrics");
    const m1 = el("div", "vd-metric");
    m1.append(el("b", "", String(days)), el("span", "", "Days verified"));

    const m2 = el("div", "vd-metric");
    const n2 = el("b", "", devices.length + " / " + MAX);
    n2.id = "devstat";
    const bar = el("div", "vbar");
    const fill = el("div", "vbar-fill");
    fill.id = "devbar";
    fill.style.width = Math.min(100, Math.round((devices.length / MAX) * 100)) + "%";
    bar.appendChild(fill);
    m2.append(n2, el("span", "", "Linked devices"), bar);

    const m3 = el("div", "vd-metric");
    const soon = el("span", "vsoon", "Coming soon");
    soon.style.alignSelf = "flex-start";
    m3.append(soon, el("span", "", "Cloud Configs"));
    metrics.append(m1, m2, m3);

    const body = el("div", "vd-body");
    const devBox = el("div", "vd-devices");
    const dHead = el("div", "vhead2");
    const count = el("span", "vcount", devices.length + " of " + MAX + " slots");
    dHead.append(el("h2", "", "Linked devices"), count);
    const devs = el("div");
    devBox.append(dHead, devs);
    if (!devices.length) devs.appendChild(el("p", "vempty", "No devices linked."));
    for (const d of devices) devs.appendChild(deviceRow(d, count, devs));

    const side = el("aside", "vd-side");
    const c1 = el("div", "vd-cell vrow-accent");
    const cTop = el("div", "vrow-top");
    cTop.append(el("h3", "", "Cloud Configs"), el("span", "vsoon", "SOON"));
    c1.append(cTop, el("p", "", "Save your settings online and use them on any device."));

    const c2 = el("div", "vd-cell");
    c2.append(
      el("h3", "", "Stay Verified"),
      el("p", "", "Link up to 8 devices to this Discord account. If you leave our Discord, you will get auto unverified.")
    );
    side.append(c1, c2);

    body.append(devBox, side);
    shell.append(head, metrics, body);
    card.replaceWith(shell);
  };

  const initDash = async () => {
    const card = byId("dash");
    const fail = () => {
      const a = el("div", "vacts-row");
      const b = el("button", "vcta-sec", "Try again");
      b.type = "button";
      b.onclick = () => location.reload();
      a.appendChild(b);
      setCard(card, "OFFLINE", "bad", "fas fa-triangle-exclamation", "bad", "Something went wrong", "Could not load. Try again in a minute.", a);
    };
    let r;
    try {
      r = await fetch(API + "/api/me", { credentials: "include" });
    } catch (e) {
      return fail();
    }
    if (r.status === 401) {
      const a = el("div", "vacts-row");
      const join = el("a", "vcta");
      join.href = "https://discord.gg/moondiety";
      join.target = "_blank";
      join.rel = "noopener";
      const jin = el("span", "vcta-in");
      jin.appendChild(el("i", "fab fa-discord"));
      jin.append(" Join our Discord");
      join.append(jin, el("i", "fas fa-arrow-right vcta-arr"));
      a.append(link("/", "vcta-sec", "fas fa-house", "Back to Home"), join);
      setCard(card, "SIGN IN", "", "fab fa-discord", "", "Sign in with Discord", "Open the verify link from the Moondiety popup in Roblox first. Then come back here.", a);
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

  bindGlow();
  if (page === "verify") initVerify();
  if (page === "verified") initVerified();
  if (page === "dashboard") initDash();
})();
