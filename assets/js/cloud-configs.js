(() => {
  const API = "https://api.moondiety.com/api/configs";
  const editor = document.querySelector("#editor");
  const save = document.querySelector("#save");
  const signIn = document.querySelector("#sign-in");
  const notice = document.querySelector("#notice");
  const importText = document.querySelector("#import-text");
  const filter = document.querySelector("#filter");
  const more = document.querySelector("#more");
  const previous = document.querySelector("#previous");
  let editedId = null;
  let page = 0;
  let universe = "";
  let busy = false;

  async function call(path, method = "GET", payload) {
    const options = { method, credentials: "include" };
    if (payload) {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(payload);
    }
    const response = await fetch(API + path, options);
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 401) signIn.hidden = false;
      const error = new Error(data.error || "Request failed");
      error.status = response.status;
      throw error;
    }
    return data;
  }

  async function act(callback) {
    if (busy) return;
    busy = true;
    notice.textContent = "";
    try {
      await callback();
    } catch (error) {
      notice.textContent = error.message;
    } finally {
      busy = false;
    }
  }

  function payload(item) {
    return { name: item.name, universeId: item.universeId, version: item.version, settings: item.settings };
  }

  function fromEditor() {
    return {
      name: editor.elements.name.value.trim(),
      universeId: editor.elements.universeId.value,
      version: 1,
      settings: { uiScale: editor.elements.uiScale.valueAsNumber, islandVisible: editor.elements.islandVisible.checked },
    };
  }

  function fillEditor(item, id = null) {
    const settings = item?.settings;
    if (typeof item?.name !== "string" || !/^[1-9][0-9]{0,15}$/.test(item.universeId) || item.version !== 1 ||
        typeof settings?.uiScale !== "number" || settings.uiScale < .6 || settings.uiScale > 1.4 ||
        typeof settings.islandVisible !== "boolean" || Object.keys(settings).length !== 2) {
      throw new Error("Invalid interface preset");
    }
    editedId = id;
    editor.elements.name.value = item.name;
    editor.elements.universeId.value = item.universeId;
    editor.elements.universeId.readOnly = Boolean(id);
    editor.elements.uiScale.value = settings.uiScale;
    editor.elements.islandVisible.checked = settings.islandVisible;
    save.textContent = id ? "Save Changes" : "Save to Cloud";
    editor.elements.name.focus();
  }

  function download(item) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload(item), null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "moondiety-preset.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function button(text, action) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = text;
    element.addEventListener("click", () => act(action));
    return element;
  }

  function render(selector, items, own, emptyMessage = "No presets yet.") {
    const list = document.querySelector(selector);
    list.replaceChildren();
    if (!items.length && emptyMessage) {
      const empty = document.createElement("li");
      empty.textContent = emptyMessage;
      list.append(empty);
    }
    for (const item of items) {
      const row = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = item.name;
      const detail = document.createElement("small");
      detail.textContent = `Universe ${item.universeId}${item.code ? ` · Code ${item.code}` : ""}`;
      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(button(own ? "Edit" : "Use in Editor", () => fillEditor(item, own ? item.id : null)));
      actions.append(button("Copy Preset", async () => {
        await navigator.clipboard.writeText(JSON.stringify(payload(item)));
        notice.textContent = "Preset copied.";
      }));
      actions.append(button("Download JSON", () => download(item)));
      if (item.code) actions.append(button("Copy Code", async () => {
        await navigator.clipboard.writeText(item.code);
        notice.textContent = `Copied ${item.code}.`;
      }));
      if (own) {
        actions.append(button(item.code ? "Unpublish" : "Publish", async () => {
          const action = item.code ? "unpublish" : "publish";
          const result = await call(`/mine/${item.id}/${action}`, "POST");
          await Promise.all([loadMine(), loadPublic(universe, 0)]);
          notice.textContent = item.code ? "Preset unpublished." : `Published with code ${result.code}.`;
        }));
        actions.append(button("Delete", async () => {
          if (!window.confirm(`Delete “${item.name}” and remove its public copy?`)) return;
          await call(`/mine/${item.id}/delete`, "POST");
          if (editedId === item.id) editor.reset();
          await Promise.all([loadMine(), loadPublic(universe, 0)]);
          notice.textContent = "Preset deleted.";
        }));
      }
      row.append(title, detail, actions);
      list.append(row);
    }
  }

  async function loadMine() {
    try {
      const { items } = await call("/mine");
      signIn.hidden = true;
      render("#mine", items, true);
    } catch (error) {
      if (error.status !== 401) throw error;
      render("#mine", [], true, "Sign in to see your cloud presets.");
    }
  }

  async function loadPublic(nextUniverse, nextPage) {
    const query = new URLSearchParams({ universeId: nextUniverse, page: nextPage });
    const result = await call(`/public?${query}`);
    universe = nextUniverse;
    page = nextPage;
    render("#public", result.items, false);
    more.hidden = !result.more;
    previous.hidden = page === 0;
  }

  editor.addEventListener("submit", event => {
    event.preventDefault();
    act(async () => {
      const item = await call(editedId ? `/mine/${editedId}` : "/mine", "POST", fromEditor());
      fillEditor(item, item.id);
      await loadMine();
      notice.textContent = "Preset saved to Cloud.";
    });
  });
  editor.addEventListener("reset", () => {
    editedId = null;
    editor.elements.universeId.readOnly = false;
    save.textContent = "Save to Cloud";
  });
  document.querySelector("#download-editor").addEventListener("click", () => {
    if (editor.reportValidity()) download(fromEditor());
  });
  document.querySelector("#load-editor").addEventListener("click", () => act(() => {
    if (!importText.value.trim()) throw new Error("Paste a preset first");
    fillEditor(JSON.parse(importText.value));
    importText.value = "";
    notice.textContent = "Preset loaded into the editor.";
  }));
  document.querySelector("#import-file").addEventListener("change", event => act(async () => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = "";
    if (file.size > 4096) throw new Error("Preset is too large");
    fillEditor(JSON.parse(await file.text()));
  }));
  document.querySelector("#lookup").addEventListener("submit", event => {
    event.preventDefault();
    act(async () => {
      render("#found", [], false, "");
      const item = await call(`/public/${event.target.elements.code.value}`);
      render("#found", [item], false);
    });
  });
  filter.addEventListener("submit", event => {
    event.preventDefault();
    act(() => loadPublic(filter.elements.universeId.value, 0));
  });
  more.addEventListener("click", () => act(() => loadPublic(universe, page + 1)));
  previous.addEventListener("click", () => act(() => loadPublic(universe, page - 1)));
  act(() => Promise.allSettled([loadMine(), loadPublic("", 0)]).then(results => {
    const failed = results.find(result => result.status === "rejected");
    if (failed) throw failed.reason;
  }));
})();
