(() => {
  const API = "https://api.moondiety.com/api/configs";
  const GAMES = [
    ["0", "Universal Hub"],
    ["994732206", "Blox Fruits"],
    ["66654135", "Murder Mystery 2"],
    ["7018190066", "Dead Rails"],
    ["383310974", "Adopt Me"],
    ["7436755782", "Grow A Garden"],
    ["10200395747", "Grow A Garden 2"],
    ["7326934954", "99 Nights In The Forest"],
    ["5750914919", "Fisch"],
    ["6035872082", "Rivals"],
    ["3647333358", "Evade"],
    ["4777817887", "Blade Ball"],
    ["6331902150", "Forsaken"],
    ["2440500124", "Doors"],
    ["7633926880", "Bloxstrike"],
    ["7219654364", "Murderers VS Sheriffs Duels"],
    ["3808081382", "The Strongest Battlegrounds"],
    ["3508322461", "Jujutsu Shenanigans"],
    ["7709344486", "Steal A Brainrot"],
    ["10563114921", "Steal an Egg"],
    ["8316902627", "Plant vs Brainrot"],
    ["7008097940", "Ink Game"],
    ["5569032992", "Dandy's World"],
    ["601130232", "Bee Swarm Simulator"],
    ["1686885941", "Brookhaven"],
    ["210851291", "Build A Boat For Treasure"],
    ["2668101271", "Fling Things and People"],
    ["16680835", "Notoriety"],
    ["10779178117", "OpenCraft"],
    ["3317771874", "Pet Simulator 99"],
    ["73885730", "Prison Life"],
    ["10773907070", "RoChess"],
    ["4778845442", "Toilet Tower Defense"],
    ["703124385", "Tower of Hell"],
    ["10777305926", "Untitled Monkey Game"],
    ["9167377564", "100 Days At Sea"],
    ["10770526777", "100 Miles Down the River"],
    ["10230942274", "Ability Arena"],
    ["10774764208", "Anime Pixel Legends"],
    ["10774649708", "Chop a Tree and Grow an Egg"],
    ["10771421858", "Dont Splash"],
    ["10267363348", "Drain The Lake"],
    ["9363735110", "Escape Tsunami for Brainrots"],
    ["10747719434", "Feed A Mosquito"],
    ["10774254581", "Find The Anomality"],
    ["10774244015", "KIT PVP FFA"],
    ["9312646406", "Land or Die!"],
    ["3717264063", "Nico's Nextbots"],
    ["10776816185", "Road To Area 51"],
    ["10776692342", "Snipe For Animals"],
    ["9534705677", "Sniper Arena"],
    ["767752328", "SPTS"],
    ["10775182046", "Throw a Seed"],
    ["10775691788", "Throw An Egg Into Space"],
    ["10766972131", "Throw Food For Animals"],
    ["10777723704", "Unstable SMP FFA"],
    ["10773416193", "Voxel Wars"],
  ];

  const byId = (id) => document.getElementById(id);
  const gridEl = byId("cfg-grid");
  const gameFilter = byId("cfg-game-filter");
  const formGame = byId("cfg-form-game");
  const searchInp = byId("cfg-search");
  const mineBtn = byId("cfg-mine-toggle");
  const signInBtn = byId("cfg-signin-btn");
  const sharePanel = byId("cfg-share-panel");
  const shareGate = byId("cfg-share-gate");
  const publishForm = byId("cfg-publish-form");
  const codeRow = byId("cfg-code-row");
  const jsonRow = byId("cfg-json-row");
  const formMsg = byId("cfg-form-msg");
  const submitBtn = byId("cfg-submit-btn");
  const pagerEl = byId("cfg-pager");
  const prevBtn = byId("cfg-prev");
  const nextBtn = byId("cfg-next");
  const pageLabel = byId("cfg-page-label");

  const state = {
    gameId: "",
    kind: "",
    sort: "top",
    q: "",
    mine: false,
    page: 0,
    signedIn: false,
    mode: "code",
  };

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function toast(msg, err) {
    if (typeof window.showToast === "function") window.showToast(msg, err);
  }

  function ago(ms) {
    const t = Number(ms) || 0;
    if (!t) return "";
    const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + "m ago";
    if (s < 86400) return Math.floor(s / 3600) + "h ago";
    if (s < 2592000) return Math.floor(s / 86400) + "d ago";
    return Math.floor(s / 2592000) + "mo ago";
  }

  function fillGames() {
    const optAll = document.createElement("option");
    optAll.value = "";
    optAll.textContent = "All Games";
    gameFilter.appendChild(optAll);
    for (const [id, name] of GAMES) {
      const o1 = document.createElement("option");
      o1.value = id;
      o1.textContent = name;
      gameFilter.appendChild(o1);
      const o2 = document.createElement("option");
      o2.value = id;
      o2.textContent = name;
      formGame.appendChild(o2);
    }
  }

  function updateAuthUI() {
    signInBtn.hidden = state.signedIn;
    mineBtn.hidden = !state.signedIn;
    shareGate.hidden = state.signedIn;
    publishForm.hidden = !state.signedIn;
  }

  function copyCode(code) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(() => toast("Copied " + code)).catch(() => toast("Copied " + code));
    } else {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch {}
      ta.remove();
      toast("Copied " + code);
    }
  }

  function renderCards(items) {
    gridEl.textContent = "";
    if (!items.length) {
      gridEl.appendChild(
        el("div", "cfg-empty", state.mine ? "You haven't shared any configs yet." : "No configs shared here yet. Click Share a Config to be the first!")
      );
      return;
    }

    for (const item of items) {
      const card = el("article", "cfg-card");

      const top = el("div", "cfg-card-top");
      const badges = el("div", "cfg-badges");
      badges.append(
        el("span", "cfg-game-pill", item.game || "Moondiety"),
        el("span", "cfg-kind-pill", item.kind === "ui" ? "UI Look" : "Script")
      );
      top.append(badges, el("span", "cfg-code-pill", item.code));

      const title = el("h3", "cfg-title", item.title);
      const desc = el("p", "cfg-desc", item.description);

      const meta = el("div", "cfg-meta");
      const author = el("div", "cfg-author");
      const img = document.createElement("img");
      img.src = item.avatar || "/media/logo.png";
      img.alt = "";
      img.loading = "lazy";
      img.onerror = () => { img.onerror = null; img.src = "/media/logo.png"; };
      const byText = item.author + (item.createdAt ? " · " + ago(item.createdAt) : "");
      author.append(img, el("span", "cfg-author-name", byText));
      meta.append(author, el("span", "cfg-uses", (item.uses || 0) + " uses"));

      const actions = el("div", "cfg-actions");
      const likeBtn = el("button", "cfg-like-btn" + (item.liked ? " is-liked" : ""));
      likeBtn.type = "button";
      const heart = el("i", item.liked ? "fas fa-heart" : "far fa-heart");
      const likeCount = el("span", "", String(item.likes || 0));
      likeBtn.append(heart, likeCount);
      likeBtn.addEventListener("click", async () => {
        if (!state.signedIn) {
          toast("Sign in with Discord to upvote configs", true);
          return;
        }
        likeBtn.disabled = true;
        try {
          const r = await fetch(`${API}/${encodeURIComponent(item.code)}/like`, { method: "POST", credentials: "include" });
          const d = await r.json();
          if (!r.ok) {
            toast(d.error || "Could not like", true);
            return;
          }
          item.liked = d.liked;
          item.likes = d.likes;
          likeBtn.classList.toggle("is-liked", Boolean(d.liked));
          heart.className = d.liked ? "fas fa-heart" : "far fa-heart";
          likeCount.textContent = String(d.likes);
        } catch {
          toast("Network error", true);
        } finally {
          likeBtn.disabled = false;
        }
      });

      const copyBtn = el("button", "cfg-copy-btn", "Copy " + item.code);
      copyBtn.type = "button";
      copyBtn.addEventListener("click", () => copyCode(item.code));

      actions.append(likeBtn, copyBtn);

      if (item.canDelete) {
        const delBtn = el("button", "cfg-del-btn");
        delBtn.type = "button";
        delBtn.title = "Delete config";
        delBtn.appendChild(el("i", "fas fa-trash"));
        delBtn.addEventListener("click", async () => {
          if (!window.confirm(`Delete "${item.title}" (${item.code})?`)) return;
          delBtn.disabled = true;
          try {
            const r = await fetch(`${API}/${encodeURIComponent(item.code)}/delete`, { method: "POST", credentials: "include" });
            if (r.ok) {
              toast("Config deleted");
              loadConfigs();
            } else {
              const d = await r.json().catch(() => ({}));
              toast(d.error || "Could not delete", true);
            }
          } catch {
            toast("Network error", true);
          } finally {
            delBtn.disabled = false;
          }
        });
        actions.appendChild(delBtn);
      }

      card.append(top, title, desc, meta, actions);
      gridEl.appendChild(card);
    }
  }

  let seq = 0;
  async function loadConfigs() {
    const id = ++seq;
    const qs = new URLSearchParams();
    if (state.gameId) qs.set("gameId", state.gameId);
    if (state.kind) qs.set("kind", state.kind);
    qs.set("sort", state.sort);
    if (state.q) qs.set("q", state.q);
    if (state.mine) qs.set("mine", "1");
    qs.set("page", String(state.page));

    const hasCookie = document.cookie.indexOf("mv_in=1") !== -1;
    try {
      const r = await fetch(`${API}/explore?${qs}`, { credentials: hasCookie || state.mine ? "include" : "omit" });
      const data = await r.json();
      if (id !== seq) return;
      if (!r.ok) {
        gridEl.textContent = "";
        gridEl.appendChild(el("div", "cfg-empty", data.error || "Could not load configs right now."));
        pagerEl.hidden = true;
        return;
      }
      state.signedIn = (hasCookie || state.mine) ? Boolean(data.signedIn) : false;
      updateAuthUI();
      renderCards(Array.isArray(data.items) ? data.items : []);
      const showPager = state.page > 0 || Boolean(data.more);
      pagerEl.hidden = !showPager;
      prevBtn.hidden = state.page === 0;
      nextBtn.hidden = !data.more;
      pageLabel.textContent = "Page " + (state.page + 1);
    } catch {
      if (id !== seq) return;
      gridEl.textContent = "";
      gridEl.appendChild(el("div", "cfg-empty", "Could not reach api.moondiety.com right now."));
      pagerEl.hidden = true;
    }
  }

  byId("cfg-open-share").addEventListener("click", () => {
    sharePanel.hidden = !sharePanel.hidden;
    updateAuthUI();
    if (!sharePanel.hidden) sharePanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  byId("cfg-close-share").addEventListener("click", () => { sharePanel.hidden = true; });
  byId("cfg-cancel-share").addEventListener("click", () => { sharePanel.hidden = true; });

  document.querySelectorAll(".cfg-mode-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.mode;
      document.querySelectorAll(".cfg-mode-tab").forEach((b) => b.classList.toggle("active", b === btn));
      codeRow.hidden = state.mode !== "code";
      jsonRow.hidden = state.mode !== "json";
    });
  });

  publishForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    formMsg.textContent = "";
    formMsg.classList.remove("is-ok");
    const fd = new FormData(publishForm);
    const body = {
      title: String(fd.get("title") || "").trim(),
      description: String(fd.get("description") || "").trim(),
      kind: String(fd.get("kind") || "script"),
    };
    if (state.mode === "code") {
      body.code = String(fd.get("code") || "").trim().toUpperCase();
      if (!/^MD-[A-Z0-9]{4,12}$/.test(body.code)) {
        formMsg.textContent = "Enter a valid short code like MD-ABC123.";
        return;
      }
    } else {
      body.gameId = String(fd.get("gameId") || "0");
      body.data = String(fd.get("data") || "").trim();
      if (!body.data) {
        formMsg.textContent = "Paste your config JSON first.";
        return;
      }
    }

    submitBtn.disabled = true;
    try {
      const r = await fetch(`${API}/publish`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) {
        formMsg.textContent = d.error || "Could not publish config.";
        return;
      }
      formMsg.classList.add("is-ok");
      formMsg.textContent = `Published! Share code: ${d.code}`;
      toast("Published " + d.code);
      publishForm.reset();
      state.page = 0;
      state.sort = "new";
      document.querySelectorAll("[data-sort]").forEach((b) => b.classList.toggle("active", b.dataset.sort === "new"));
      loadConfigs();
    } catch {
      formMsg.textContent = "Network error, try again.";
    } finally {
      submitBtn.disabled = false;
    }
  });

  gameFilter.addEventListener("change", () => {
    state.gameId = gameFilter.value;
    state.page = 0;
    loadConfigs();
  });

  document.querySelectorAll("[data-kind]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.kind = btn.dataset.kind;
      state.page = 0;
      document.querySelectorAll("[data-kind]").forEach((b) => b.classList.toggle("active", b === btn));
      loadConfigs();
    });
  });

  document.querySelectorAll("[data-sort]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.sort = btn.dataset.sort;
      state.page = 0;
      document.querySelectorAll("[data-sort]").forEach((b) => b.classList.toggle("active", b === btn));
      loadConfigs();
    });
  });

  mineBtn.addEventListener("click", () => {
    state.mine = !state.mine;
    state.page = 0;
    mineBtn.classList.toggle("active", state.mine);
    loadConfigs();
  });

  let searchTimer = null;
  searchInp.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.q = searchInp.value.trim();
      state.page = 0;
      loadConfigs();
    }, 260);
  });

  prevBtn.addEventListener("click", () => {
    if (state.page > 0) {
      state.page--;
      loadConfigs();
    }
  });
  nextBtn.addEventListener("click", () => {
    state.page++;
    loadConfigs();
  });

  fillGames();
  updateAuthUI();
  loadConfigs();
})();
