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

  const fmtTime = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h >= 100) return h.toLocaleString() + "h";
    if (h > 0) return m > 0 ? h + "h " + m + "m" : h + "h";
    return m + "m";
  };

  const fmtNum = (n) => Math.max(0, Math.floor(Number(n) || 0)).toLocaleString();

  const plural = (n, one, many) => fmtNum(n) + " " + (Number(n) === 1 ? one : many);

  const sortVal = (entry, sort) => {
    if (sort === "games") return plural(entry.gamesPlayed, "game", "games");
    if (sort === "runs") return plural(entry.runs, "run", "runs");
    if (sort === "streak") return fmtNum(entry.streakDays) + "d streak";
    return fmtTime(entry.playtimeSec);
  };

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
    const qp = new URLSearchParams(location.search);
    const err = qp.get("error");
    if (!err) return;
    const code = (qp.get("code") || "").replace(/[^A-Za-z0-9_:-]/g, "");
    const texts = {
      full: ["You already linked 8 devices. Remove one on your dashboard, then try again.", "fas fa-link-slash"],
      denied: ["You did not allow Discord. Try again from the popup.", "fas fa-xmark"],
      busy: ["Discord is busy. Wait a few seconds and try again.", "fas fa-hourglass-half"],
      servers: ["Your Discord account is in 100 servers already. Leave 1 server and try again.", "fas fa-server"],
      unverified: ["Verify your Discord email or phone number first, then try again.", "fas fa-envelope"],
      manual: ["Discord could not auto-join your account. Join our Discord server first using the SAME Discord account logged into your browser, then open your verify link again.", "fab fa-discord"],
      banned: ["This Discord account cannot join the Moondiety server.", "fas fa-ban"],
      expired: ["Verification timed out. Tap Verify with Discord again to start a fresh check.", "fas fa-clock"],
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
    byId("vsub").textContent = code ? t[0] + " (" + code + ")" : t[0];
    const steps = byId("vsteps");
    if (steps) steps.hidden = true;
    const main = byId("vmain");
    if (err !== "full" && main) main.remove();
  };

  const defaultAvatar = (u) => {
    const uid = u && (u.discordId || u.id);
    if (uid && /^\d+$/.test(String(uid))) {
      try {
        return "https://cdn.discordapp.com/embed/avatars/" + Number((BigInt(String(uid)) >> 22n) % 6n) + ".png";
      } catch (e) {}
    }
    return "/media/logo.png";
  };

  const avatarUrl = (u) => {
    const a = u && (u.avatar_url || u.avatarUrl || u.avatar);
    if (!a) return defaultAvatar(u);
    if (/^https?:\/\//.test(a)) return a;
    const uid = u && (u.id || u.discordId);
    if (uid) return "https://cdn.discordapp.com/avatars/" + uid + "/" + a + ".png?size=128";
    return defaultAvatar(u);
  };

  const bindAvatarFallback = (img, u) => {
    const def = defaultAvatar(u);
    img.onerror = () => {
      if (img.src !== def && def !== "/media/logo.png") {
        img.onerror = () => {
          img.onerror = null;
          img.src = "/media/logo.png";
        };
        img.src = def;
        return;
      }
      img.onerror = null;
      img.src = "/media/logo.png";
    };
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
    const devstat = byId("devstat");
    if (devstat) devstat.textContent = left + " / " + MAX;
    const bar = byId("devbar");
    if (bar) bar.style.width = Math.min(100, Math.round((left / MAX) * 100)) + "%";
    const oldBox = devs.querySelector(".vd-linkbox");
    if (oldBox) oldBox.remove();
    if (left < MAX) devs.appendChild(buildLinkBox(left > 0));
  };

  const extractHwid = (raw) => {
    const t = String(raw || "").trim();
    if (!t) return "";
    try {
      const u = new URL(t);
      const q = u.searchParams.get("hwid");
      if (q) return q.trim();
    } catch (e) {}
    const m = t.match(/hwid=([^&#\s]+)/i);
    if (m) return decodeURIComponent(m[1]).trim();
    return t;
  };

  const buildLinkBox = (compact) => {
    const box = el("div", compact ? "vd-linkbox compact" : "vd-linkbox");
    box.appendChild(el("div", "vd-linkhead", compact ? "Link another device" : "No devices linked yet"));
    box.appendChild(
      el(
        "p",
        "vd-linksub",
        compact
          ? "Copy a verify link from Roblox on your other PC or emulator and paste it here."
          : "Run Moondiety in Roblox, tap Copy Verify Link in the popup, and paste that link below (or open it directly)."
      )
    );
    const form = el("form", "vd-linkform");
    const inp = el("input", "vd-linkinp");
    inp.type = "text";
    inp.placeholder = "Paste verify link from Roblox...";
    inp.autocomplete = "off";
    const btn = el("button", "vsmall vd-linkbtn", "Link Device");
    btn.type = "submit";
    const err = el("p", "verr");
    err.hidden = true;
    form.onsubmit = (ev) => {
      ev.preventDefault();
      const hw = extractHwid(inp.value);
      if (!/^[A-Za-z0-9:_-]{8,200}$/.test(hw)) {
        err.textContent = "Paste the full verify link you copied in Roblox.";
        err.hidden = false;
        return;
      }
      err.hidden = true;
      btn.disabled = true;
      btn.textContent = "Linking...";
      location.href = API + "/auth/login?hwid=" + encodeURIComponent(hw);
    };
    form.append(inp, btn);
    box.append(form, err);
    return box;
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
      sessionStorage.removeItem("md_nav_user");
    } catch (e) {}
    try {
      await fetch(API + "/auth/logout", { method: "POST", credentials: "include" });
    } catch (e) {}
    location.reload();
  };

  const showUser = (card, u) => {
    const uname = u.username || u.name || u.global_name || "Dashboard";
    const uid = u.discordId || u.id || "";
    const uav = avatarUrl(u);
    try {
      sessionStorage.setItem("md_nav_user", JSON.stringify({ ts: Date.now(), username: uname, avatar: uav, id: uid }));
    } catch (e) {}
    if (window.renderNavAccount) window.renderNavAccount({ username: uname, avatar: uav, id: uid });
    const devices = Array.isArray(u.devices) ? u.devices : [];
    const since = toMs(u.verified_at || u.verifiedAt || u.created_at || u.createdAt);
    const days = since ? Math.max(0, Math.floor((Date.now() - since) / 86400000)) : 0;

    const shell = el("section", "vshell");
    shell.appendChild(makeBar("MOONDIETY DASHBOARD", "VERIFIED", "good"));

    const head = el("div", "vd-head");
    const prof = el("div", "vd-prof");
    const avWrap = el("div", "vavatar-wrap");
    const av = el("img", "vavatar");
    av.src = uav;
    av.alt = "";
    av.width = 58;
    av.height = 58;
    bindAvatarFallback(av, u);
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

    const soonMetric = (label) => {
      const m = el("div", "vd-metric");
      const pill = el("span", "vsoon", "Coming soon");
      pill.style.alignSelf = "flex-start";
      m.append(pill, el("span", "", label));
      return m;
    };

    const st = u.statsReady && u.stats ? u.stats : null;
    const metrics = el("div", "vd-metrics");
    const m1 = el("div", "vd-metric");
    m1.append(el("b", "", String(days)), el("span", "", "Days verified"));

    let m2, m3, m4;
    if (st) {
      m2 = el("div", "vd-metric");
      m2.append(el("b", "", fmtTime(st.playtimeSec)), el("span", "", "Playtime"));

      m3 = el("div", "vd-metric");
      m3.append(
        el("b", "", fmtNum(st.gamesPlayed)),
        el("span", "", st.topGame ? "Games · Top: " + st.topGame : "Games played")
      );

      m4 = el("div", "vd-metric");
      m4.append(
        el("b", "", fmtNum(st.runs)),
        el("span", "", st.streakDays ? "Runs · " + fmtNum(st.streakDays) + "d streak" : "Total runs")
      );
    } else {
      m2 = soonMetric("Playtime");
      m3 = soonMetric("Games played");
      m4 = soonMetric("Total runs");
    }
    metrics.append(m1, m2, m3, m4);

    const body = el("div", "vd-body");
    const devBox = el("div", "vd-devices");

    const det = el("div", "vd-detail");
    const detHead = el("div", "vhead2");
    detHead.append(el("h2", "", "Personal Stats"), link("/leaderboard", "vbelow-link", "fas fa-trophy", "Global Rankings"));
    const detGrid = el("div", "vd-detail-grid");
    const detCell = (label, valText, isSoon) => {
      const c = el("div", "vd-statbox");
      c.appendChild(el("span", "vd-statlbl", label));
      c.appendChild(isSoon ? el("span", "vsoon", valText) : el("b", "vd-statval", valText));
      return c;
    };
    detGrid.append(
      detCell("Daily Streak", st ? plural(st.streakDays, "day", "days") : "Coming soon", !st),
      detCell("Favorite Game", st ? (st.topGame || "None yet") : "Coming soon", !st),
      detCell("Global Standing", st ? "Active · Top 100" : "Ready on launch", !st)
    );
    det.append(detHead, detGrid);

    const dHead = el("div", "vhead2");
    const count = el("span", "vcount", devices.length + " of " + MAX + " slots");
    dHead.append(el("h2", "", "Linked devices"), count);
    const bar = el("div", "vbar vd-devbar");
    const fill = el("div", "vbar-fill");
    fill.id = "devbar";
    fill.style.width = Math.min(100, Math.round((devices.length / MAX) * 100)) + "%";
    bar.appendChild(fill);
    const devs = el("div");
    devBox.append(det, dHead, bar, devs);
    for (const d of devices) devs.appendChild(deviceRow(d, count, devs));
    if (!devices.length) devs.appendChild(buildLinkBox(false));
    else if (devices.length < MAX) devs.appendChild(buildLinkBox(true));

    const side = el("aside", "vd-side");
    const c1 = el("div", "vd-cell vrow-accent");
    c1.append(
      el("h3", "", "Cloud Configs"),
      el("p", "", "Sync your presets across devices or find a public preset by game or code."),
      link("/config", "vcta-sec vd-rank-btn", "fas fa-cloud", "Share a Config"),
      link("/config#community", "vcta-sec vd-rank-btn", "fas fa-users", "Community Configs")
    );

    const cPriv = el("div", "vd-cell");
    const pTop = el("div", "vrow-top");
    if (st) {
      let hidden = Boolean(u.hideLeaderboard);
      pTop.append(el("h3", "", "Leaderboard Privacy"));
      const pText = el("p", "", hidden ? "You are hidden from the public global ranking." : "Your Discord name and stats show on the global ranking.");
      const pBtn = el("button", "vlb-priv-btn" + (hidden ? " is-hidden" : ""), hidden ? "Hidden from Ranking" : "Shown on Ranking");
      pBtn.type = "button";
      pBtn.onclick = async () => {
        pBtn.disabled = true;
        const next = !hidden;
        try {
          const res = await fetch(API + "/api/privacy", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ hideLeaderboard: next })
          });
          if (res.ok) {
            hidden = next;
            pBtn.className = "vlb-priv-btn" + (hidden ? " is-hidden" : "");
            pBtn.textContent = hidden ? "Hidden from Ranking" : "Shown on Ranking";
            pText.textContent = hidden ? "You are hidden from the public global ranking." : "Your Discord name and stats show on the global ranking.";
          }
        } catch (e) {}
        pBtn.disabled = false;
      };
      cPriv.append(pTop, pText, pBtn);
    } else {
      pTop.append(el("h3", "", "Leaderboard Privacy"), el("span", "vsoon", "SOON"));
      cPriv.append(pTop, el("p", "", "Hide yourself from the global ranking anytime once stats go live."));
    }

    const cRank = el("div", "vd-cell");
    cRank.append(
      el("h3", "", "Global Rankings"),
      el("p", "", "Compare your playtime, games played, and streaks with the Top 100 players."),
      link("/leaderboard", "vcta-sec vd-rank-btn", "fas fa-trophy", "View Global Rankings")
    );

    const c2 = el("div", "vd-cell");
    c2.append(
      el("h3", "", "Stay Verified"),
      el("p", "", "Link up to 8 devices to this Discord account. If you leave our Discord, you will get auto unverified.")
    );
    side.append(c1, cPriv, cRank, c2);

    body.append(devBox, side);
    shell.append(head, metrics, body);
    card.replaceWith(shell);
  };

  let lbSort = "playtime";
  let lbQuery = "";
  let lbSeq = 0;
  const lbCache = {};
  const lbTried = {};

  const sortMetric = (entry, sort) => {
    if (sort === "games") return Number(entry.gamesPlayed) || 0;
    if (sort === "runs") return Number(entry.runs) || 0;
    if (sort === "streak") return Number(entry.streakDays) || 0;
    return Number(entry.playtimeSec) || 0;
  };

  const sortLbFallback = (baseData, sort) => {
    const list = Array.isArray(baseData && baseData.entries) ? baseData.entries.slice() : [];
    list.sort((a, b) => (sortMetric(b, sort) - sortMetric(a, sort)) || ((Number(b.playtimeSec) || 0) - (Number(a.playtimeSec) || 0)));
    const ranked = list.map((entry, idx) => Object.assign({}, entry, { rank: idx + 1 }));
    let nextMe = null;
    if (baseData.me) {
      const found = ranked.find((e) =>
        (baseData.me.discordId && e.discordId === baseData.me.discordId) ||
        (!baseData.me.discordId && baseData.me.username && e.username === baseData.me.username)
      );
      nextMe = found ? Object.assign({}, baseData.me, { rank: found.rank }) : baseData.me;
    }
    return {
      ready: true,
      sort,
      entries: ranked,
      me: nextMe,
      user: baseData.user || null,
      global: baseData.global || {}
    };
  };

  const mkPodAvatar = (entry) => {
    const u = entry || {};
    const img = el("img", "vlb-av");
    img.src = avatarUrl(u);
    img.alt = "";
    img.width = 48;
    img.height = 48;
    bindAvatarFallback(img, u);
    return img;
  };

  const renderLbGlobal = (box, data) => {
    if (!box) return;
    const ready = Boolean(data && data.ready);
    const g = (data && data.global) || {};
    box.textContent = "";
    box.appendChild(makeBar("GLOBAL STATS", ready ? "LIVE" : "TRACKING", ready ? "good" : ""));
    const grid = el("div", "vd-metrics");

    const addLive = (val, lbl) => {
      const m = el("div", "vd-metric");
      m.append(el("b", "", val), el("span", "", lbl));
      grid.appendChild(m);
    };
    const addSoon = (lbl) => {
      const m = el("div", "vd-metric");
      const pill = el("span", "vsoon", "Coming soon");
      pill.style.alignSelf = "flex-start";
      m.append(pill, el("span", "", lbl));
      grid.appendChild(m);
    };

    addLive(typeof g.verifiedUsers === "number" ? fmtNum(g.verifiedUsers) : "...", "Verified Players");
    if (ready && g.totalPlaytimeSec > 0) addLive(fmtTime(g.totalPlaytimeSec), "Total Playtime");
    else addSoon("Total Playtime");
    if (ready && g.totalRuns > 0) addLive(fmtNum(g.totalRuns), "Total Runs");
    else addSoon("Total Runs");
    addLive(ready && g.gamesTracked > 0 ? fmtNum(g.gamesTracked) : "35+", "Games Supported");

    box.appendChild(grid);
  };

  const renderLbStanding = (box, data) => {
    if (!box) return;
    const ready = Boolean(data && data.ready);
    const user = data && data.user ? data.user : null;
    const me = data && data.me ? data.me : null;
    box.textContent = "";

    if (user) {
      box.appendChild(makeBar("YOUR STANDING", me ? "RANK #" + me.rank : "VERIFIED", "good"));
      const wrap = el("div", "vlb-stand");
      const prof = el("div", "vd-prof");
      const avWrap = el("div", "vavatar-wrap");
      const av = el("img", "vavatar");
      av.src = avatarUrl(user);
      av.alt = "";
      av.width = 58;
      av.height = 58;
      bindAvatarFallback(av, user);
      avWrap.append(av, el("span", "vavatar-dot"));
      const who = el("div");
      who.appendChild(el("div", "vname", user.username || "Discord user"));
      const subTxt = me
        ? "Ranked #" + me.rank + " · " + sortVal(me, lbSort) + " · " + plural(me.gamesPlayed, "game", "games")
        : ready
          ? "Run any supported game with Moondiety to enter the Top 100."
          : "Verified! Your stats will count here as soon as rankings go live.";
      who.appendChild(el("p", "vlb-stand-sub", subTxt));
      prof.append(avWrap, who);

      const acts = el("div", "vd-actions");
      acts.appendChild(link("/dashboard", "vcta", "fas fa-chart-simple", "View Detailed Stats"));
      wrap.append(prof, acts);
      box.appendChild(wrap);
      return;
    }

    box.appendChild(makeBar("YOUR STANDING", "ENTER RANKINGS", ""));
    const wrap = el("div", "vlb-stand");
    const left = el("div", "vd-prof");
    const ring = el("div", "vring vlb-stand-ic");
    ring.appendChild(el("i", "fab fa-discord"));
    const info = el("div");
    info.append(
      el("div", "vname", "Sign in to enter the rankings"),
      el("p", "vlb-stand-sub", "Verify with Discord to show your already recorded stats on the rankings.")
    );
    left.append(ring, info);

    const acts = el("div", "vd-actions vlb-stand-acts");
    const login = el("a", "vcta");
    login.href = API + "/auth/login?next=leaderboard";
    const lin = el("span", "vcta-in");
    lin.appendChild(el("i", "fab fa-discord"));
    lin.append(" Sign in with Discord");
    login.append(lin, el("i", "fas fa-arrow-right vcta-arr"));
    acts.append(login, link("/dashboard", "vcta-sec", "fas fa-user", "My Dashboard"));
    wrap.append(left, acts);
    box.appendChild(wrap);
  };

  const renderLbRows = (listEl, rest) => {
    listEl.textContent = "";
    const q = lbQuery.trim().toLowerCase();
    const filtered = q ? rest.filter((e) => (e.username || "").toLowerCase().includes(q)) : rest;
    if (!filtered.length) {
      listEl.appendChild(el("p", "vempty", "No matching players found."));
      return;
    }
    for (const entry of filtered) {
      const row = el("div", "vlb-row");
      const rLeft = el("div", "vlb-row-left");
      const av = mkPodAvatar(entry);
      av.className = "vlb-row-av";
      av.width = 34;
      av.height = 34;
      const info = el("div", "vlb-row-info");
      info.append(
        el("div", "vlb-row-name", entry.username || "Discord user"),
        el("div", "vlb-row-sub", (entry.topGame ? entry.topGame + " · " : "") + plural(entry.gamesPlayed, "game", "games") + " · " + plural(entry.runs, "run", "runs") + " · " + fmtNum(entry.streakDays) + "d streak")
      );
      rLeft.append(el("span", "vlb-row-rank", "#" + entry.rank), av, info);
      row.append(rLeft, el("div", "vlb-row-val", sortVal(entry, lbSort)));
      listEl.appendChild(row);
    }
  };

  const renderLeaderboard = (box, data) => {
    const ready = Boolean(data && data.ready);
    const entries = Array.isArray(data && data.entries) ? data.entries : [];
    const me = data && data.me ? data.me : null;
    box.textContent = "";
    box.appendChild(makeBar("GLOBAL RANKING", ready ? "TOP 100" : "COMING SOON", ready ? "good" : ""));

    const wrap = el("div", "vlb-wrap");
    const top = el("div", "vlb-head");
    const titleBox = el("div", "vlb-titlebox");
    const h2 = el("h2", "", "Top 100 Leaderboard");
    const sub = el("p", "", ready ? "Verified players ranked across Moondiety." : "Playtime, games played, and Top 100 rankings are coming soon.");
    titleBox.append(h2, sub);

    const tabs = el("div", "vlb-tabs");
    const tabDefs = [
      ["playtime", "Playtime"],
      ["games", "Games"],
      ["runs", "Runs"],
      ["streak", "Streak"]
    ];
    for (const [key, label] of tabDefs) {
      const b = el("button", "vlb-tab" + (lbSort === key ? " active" : ""), label);
      b.type = "button";
      b.onclick = () => {
        if (lbSort === key) return;
        lbSort = key;
        initLeaderboard();
      };
      tabs.appendChild(b);
    }
    top.append(titleBox, tabs);
    wrap.appendChild(top);

    if (!ready) {
      const podium = el("div", "vlb-podium");
      const preview = [
        [2, "p2", "fas fa-medal"],
        [1, "p1", "fas fa-crown"],
        [3, "p3", "fas fa-award"]
      ];
      for (const [rank, cls, icon] of preview) {
        const pod = el("div", "vlb-pod locked " + cls);
        const crest = el("div", "vlb-pod-ic");
        crest.appendChild(el("i", icon));
        pod.append(
          el("span", "vlb-rank", "#" + rank),
          crest,
          el("div", "vlb-pod-name", "Open Slot"),
          el("div", "vlb-pod-val", "Soon")
        );
        podium.appendChild(pod);
      }

      const note = el("p", "vlb-soon-note", "Verify with Discord to enter the rankings and record your stats. Top leaderboard players may earn rewards.");
      const chips = el("div", "vlb-chips");
      for (const [icon, lbl] of [
        ["fas fa-clock", "Playtime"],
        ["fas fa-gamepad", "Games Played"],
        ["fas fa-bolt", "Total Runs"],
        ["fas fa-fire", "Daily Streak"]
      ]) {
        const c = el("span", "vlb-chip");
        c.appendChild(el("i", icon));
        c.append(" " + lbl);
        chips.appendChild(c);
      }
      wrap.append(podium, note, chips);
      box.appendChild(wrap);
      return;
    }

    if (me) {
      const strip = el("div", "vlb-me");
      const left = el("div", "vlb-me-left");
      left.append(el("span", "vlb-me-tag", "YOUR RANK"), el("strong", "vlb-me-num", "#" + me.rank), el("span", "vlb-me-user", me.username || "You"));
      const right = el("div", "vlb-me-val", sortVal(me, lbSort) + " · " + plural(me.gamesPlayed, "game", "games"));
      strip.append(left, right);
      wrap.appendChild(strip);
    }

    if (!entries.length) {
      wrap.appendChild(el("p", "vempty", "No ranked players yet. Run Moondiety to be first on the board."));
      box.appendChild(wrap);
      return;
    }

    const podOrder = [];
    if (entries[1]) podOrder.push([entries[1], "p2", "fas fa-medal"]);
    if (entries[0]) podOrder.push([entries[0], "p1", "fas fa-crown"]);
    if (entries[2]) podOrder.push([entries[2], "p3", "fas fa-award"]);

    const podium = el("div", "vlb-podium");
    for (const [entry, cls, icon] of podOrder) {
      const pod = el("div", "vlb-pod " + cls);
      const topRow = el("div", "vlb-pod-top");
      topRow.append(el("span", "vlb-rank", "#" + entry.rank), el("i", icon + " vlb-pod-badge"));
      const subMeta = entry.topGame ? "Top: " + entry.topGame : plural(entry.gamesPlayed, "game", "games");
      pod.append(topRow, mkPodAvatar(entry), el("div", "vlb-pod-name", entry.username || "Discord user"), el("div", "vlb-pod-val", sortVal(entry, lbSort)), el("div", "vlb-pod-sub", subMeta));
      podium.appendChild(pod);
    }
    wrap.appendChild(podium);

    const rest = entries.slice(3);
    if (rest.length) {
      const search = el("input", "vlb-search");
      search.type = "search";
      search.placeholder = "Search players #4 to #" + entries.length + "...";
      search.value = lbQuery;
      const list = el("div", "vlb-list");
      search.oninput = () => {
        lbQuery = search.value;
        renderLbRows(list, rest);
      };
      renderLbRows(list, rest);
      wrap.append(search, list);
    }

    box.appendChild(wrap);
  };

  const initLeaderboard = async () => {
    const box = byId("leaderboard");
    if (!box) return;
    const gBox = byId("lb-global");
    const sBox = byId("lb-standing");
    const sort = lbSort;
    const seq = ++lbSeq;

    const draw = (payload) => {
      renderLbGlobal(gBox, payload);
      renderLbStanding(sBox, payload);
      renderLeaderboard(box, payload);
    };

    if (lbCache[sort]) {
      draw(lbCache[sort]);
      return;
    }

    let renderedInstant = false;
    if (sort !== "playtime" && lbCache.playtime && lbCache.playtime.ready) {
      draw(sortLbFallback(lbCache.playtime, sort));
      renderedInstant = true;
    }

    if (lbTried[sort] && renderedInstant) return;
    lbTried[sort] = true;

    let data = { ready: false, sort, entries: [], me: null, user: null, global: {} };
    try {
      const isPub = document.cookie.indexOf("mv_in=1") === -1;
      const r = await fetch(
        API + "/api/leaderboard?sort=" + encodeURIComponent(sort) + (isPub ? "&pub=1" : ""),
        { credentials: isPub ? "omit" : "include" }
      );
      if (r.ok) {
        const parsed = await r.json();
        if (parsed && typeof parsed === "object") data = parsed;
      }
    } catch (e) {}
    if (seq !== lbSeq) return;
    if (data && data.ready) {
      lbCache[sort] = data;
      draw(data);
    } else if (!renderedInstant) {
      draw(data);
    }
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
      const login = el("a", "vcta");
      login.href = API + "/auth/login?next=dashboard";
      const lin = el("span", "vcta-in");
      lin.appendChild(el("i", "fab fa-discord"));
      lin.append(" Sign in with Discord");
      login.append(lin, el("i", "fas fa-arrow-right vcta-arr"));
      a.append(login, link("/leaderboard", "vcta-sec", "fas fa-trophy", "Global Rankings"), link("/", "vcta-sec", "fas fa-house", "Home"));
      setCard(card, "SIGN IN", "", "fab fa-discord", "", "Sign in with Discord", "Sign in with Discord to view your personal stats, linked devices, and manage your account.", a);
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
  if (page === "leaderboard") initLeaderboard();
})();
