// App entry: boot, rendering, and all user interactions (delegated event handlers).
// Visitors get a read-only notebook. With a GitHub token connected, every change is committed to the repo.
import { $, copyText, toast } from "./util.js";
import { byId, isFiltered, loadPrefs, savePrefs, state } from "./state.js";
import { clearToken, deleteImage, getToken, loadItems, saveToken, updateItems, verifyToken } from "./store.js";
import { renderList, renderRail } from "./views/list.js";
import { bibtex, renderDetail } from "./views/detail.js";
import { closeSheet, openSheet } from "./views/sheet.js";
import {
  addImages, addVideoRow, beginEdit, collect, commitUploads, discardUploads,
  isUploading, removeMedia, renderEditor, switchType
} from "./views/editor.js";
import { renderSettings } from "./views/settings.js";

const PUBLISH_NOTE = "The public site updates in about 2 minutes.";

/* ---------- Rendering ---------- */

function render() {
  $("#editActions").hidden = !state.canEdit;
  $("#editLink").textContent = state.canEdit ? "Edit mode: on" : "Edit";
  renderRail();
  renderList();
  if (state.mode === "view" && state.openId) {
    if (byId(state.openId)) renderDetail(); else closeSheet();
  }
}

function showItem(id) {
  if (!byId(id)) return;
  state.openId = id;
  state.mode = "view";
  state.confirmDel = false;
  renderDetail();
  $("#sheetBody").scrollTop = 0;
  openSheet("Entry");
  setHash(id);
}

function openEditor(item) {
  if (!state.canEdit) return openSettings();
  beginEdit(item);
  state.mode = "edit";
  state.openId = item?.id || null;
  renderEditor(item);
  openSheet(item ? "Edit entry" : "New entry");
  setTimeout(() => $("#f_title")?.focus(), 250);
  return undefined;
}

function leaveEditor() {
  discardUploads();
  const cur = byId(state.openId);
  if (cur) showItem(cur.id); else close();
}

function openSettings(message) {
  state.mode = "settings";
  state.openId = null;
  renderSettings(message);
  openSheet("Edit mode");
}

function close() {
  if (state.mode === "edit") discardUploads();
  closeSheet();
  setHash("");
}

/* Each entry has a shareable link: …/research-notebook/#<entry-id> */
function setHash(id) {
  const url = id ? `#${encodeURIComponent(id)}` : location.pathname + location.search;
  history.replaceState(null, "", url);
}

/* ---------- Loading ---------- */

async function load({ live = false } = {}) {
  try {
    state.items = await loadItems({ live });
    state.ready = "ready";
  } catch (err) {
    if (live && err.status === 401) {
      clearToken();
      state.canEdit = false;
      toast(err.message);
      return load();
    }
    state.ready = "error";
  }
  render();
  return undefined;
}

async function boot() {
  loadPrefs();
  state.canEdit = Boolean(getToken());
  render();
  await load({ live: state.canEdit });
  const id = decodeURIComponent(location.hash.slice(1));
  if (id && byId(id)) showItem(id);
}

/* ---------- Changes (each one is a commit) ---------- */

const short = (t) => (String(t).length > 60 ? `${String(t).slice(0, 57)}…` : String(t));

async function commit(change, message) {
  state.items = await updateItems(change, message);
  render();
}

async function setStatus(id, status) {
  const it = byId(id);
  if (!it) return;
  const prev = it.status;
  it.status = status;
  render();
  try {
    await commit((items) => items.map((i) => (i.id === id ? { ...i, status, updatedAt: Date.now() } : i)),
      `notebook: mark “${short(it.title)}” ${status}`);
    toast(status === "done" ? `Marked as done. ${PUBLISH_NOTE}` : `Status updated. ${PUBLISH_NOTE}`);
  } catch (err) {
    it.status = prev;
    render();
    toast(err.message);
  }
}

async function deleteCurrent() {
  const cur = byId(state.openId);
  if (!cur) return;
  try {
    await commit((items) => items.filter((i) => i.id !== cur.id)
      .map((i) => ((i.links || []).includes(cur.id) ? { ...i, links: i.links.filter((l) => l !== cur.id) } : i)),
    `notebook: delete “${short(cur.title)}”`);
    (cur.media || []).filter((m) => m.kind === "image").forEach((m) => deleteImage(m.path));
    close();
    toast(`Entry deleted. ${PUBLISH_NOTE}`);
  } catch (err) {
    state.confirmDel = false;
    renderDetail();
    toast(err.message);
  }
}

async function saveEditor(e) {
  e.preventDefault();
  const prev = state.openId ? byId(state.openId) : null;
  const item = collect(prev);
  const err = $("#formErr");
  if (!item.title) { err.textContent = "Add a title to save this entry."; $("#f_title").focus(); return; }
  if (isUploading()) { err.textContent = "Wait for the images to finish uploading, then save."; return; }
  const btn = $("#saveBtn");
  btn.disabled = true;
  btn.textContent = "Saving…";
  const now = Date.now();
  const saved = prev
    ? { ...prev, ...item, createdAt: prev.createdAt || now, updatedAt: now }
    : { id: crypto.randomUUID(), ...item, createdAt: now, updatedAt: now };
  try {
    await commit((items) => (items.some((i) => i.id === saved.id)
      ? items.map((i) => (i.id === saved.id ? saved : i))
      : [...items, saved]),
    `notebook: ${prev ? "update" : "add"} “${short(saved.title)}”`);
    commitUploads(saved);
    showItem(saved.id);
    toast(`${prev ? "Changes saved" : "Entry added"}. ${PUBLISH_NOTE}`);
  } catch (ex) {
    btn.disabled = false;
    btn.textContent = prev ? "Save changes" : "Add entry";
    err.textContent = ex.message;
  }
}

async function connect(e) {
  e.preventDefault();
  const form = e.target;
  const token = form.elements.namedItem("token").value.trim();
  const errEl = $("#connectErr");
  if (!/^(github_pat_|ghp_)\w{20,}$/.test(token)) {
    errEl.textContent = "Paste a GitHub token. Fine-grained tokens start with github_pat_.";
    return;
  }
  const btn = $("#connectBtn");
  btn.disabled = true;
  try {
    await verifyToken(token);
    saveToken(token, form.elements.namedItem("remember").checked);
    state.canEdit = true;
    form.reset();
    await load({ live: true });
    renderSettings();
    toast("Connected. You can now add and edit entries.");
  } catch (err) {
    errEl.textContent = err.message;
    btn.disabled = false;
  }
}

function exportJson() {
  const data = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), items: state.items }, null, 1);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  a.download = `research-notebook-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- Event wiring ---------- */

const editOnly = (fn) => (el) => (state.canEdit ? fn(el) : openSettings());

const ACTIONS = {
  "new": editOnly(() => openEditor(null)),
  "settings": () => openSettings(),
  "close": () => close(),
  "clear": () => { state.q = ""; $("#q").value = ""; state.type = "all"; state.status = "all"; state.tags.clear(); render(); },
  "edit": editOnly(() => { const cur = byId(state.openId); if (cur) openEditor(cur); }),
  "cancel-edit": () => leaveEditor(),
  "del": editOnly(() => { state.confirmDel = true; renderDetail(); }),
  "del-no": () => { state.confirmDel = false; renderDetail(); },
  "del-yes": editOnly(() => deleteCurrent()),
  "done": editOnly(() => state.openId && setStatus(state.openId, "done")),
  "undone": editOnly(() => state.openId && setStatus(state.openId, "queued")),
  "copybib": (el) => { const cur = byId(state.openId); if (cur) copyText(bibtex(cur), el); },
  "addfeat": () => {
    const fe = $("#featEdit");
    fe.insertAdjacentHTML("beforeend", `<div class="featrow"><input class="mono" placeholder="name" aria-label="Feature name" data-fk="name" dir="auto"><input class="mono" placeholder="type" aria-label="Feature type" data-fk="dtype" dir="auto"><input class="fdesc" placeholder="description" aria-label="Feature description" data-fk="desc" dir="auto"><button class="xbtn" type="button" data-act="rmfeat" aria-label="Remove feature">×</button></div>`);
    fe.lastElementChild.querySelector("input").focus();
  },
  "rmfeat": (el) => {
    const rows = $("#featEdit").children;
    if (rows.length > 1) el.closest(".featrow").remove();
    else el.closest(".featrow").querySelectorAll("input").forEach((i) => { i.value = ""; });
  },
  "addvid": () => addVideoRow(),
  "disconnect": () => { clearToken(); state.canEdit = false; render(); renderSettings(); toast("Disconnected. The token was removed from this browser."); },
  "export": () => exportJson()
};

document.addEventListener("click", (e) => {
  const t = e.target;
  const pick = (sel) => t.closest(sel);
  let el;
  if ((el = pick("[data-type]"))) { state.type = el.dataset.type; return render(); }
  if ((el = pick("[data-status]"))) { state.status = el.dataset.status; return render(); }
  if ((el = pick("button[data-tag]"))) { const v = el.dataset.tag; state.tags.has(v) ? state.tags.delete(v) : state.tags.add(v); return render(); }
  if ((el = pick("[data-view]"))) { state.view = el.dataset.view; savePrefs(); return render(); }
  if ((el = pick("[data-open]"))) return showItem(el.dataset.open);
  if ((el = pick("[data-toggle]"))) { const it = byId(el.dataset.toggle); return it && state.canEdit && setStatus(it.id, it.status === "done" ? "queued" : "done"); }
  if ((el = pick("[data-rmmedia]"))) return removeMedia(+el.dataset.rmmedia);
  if ((el = pick("[data-act]"))) {
    const fn = ACTIONS[el.dataset.act];
    if (fn) return fn(el);
  }
  return undefined;
});

document.addEventListener("submit", (e) => {
  if (e.target.id === "edForm") return saveEditor(e);
  if (e.target.id === "connectForm") return connect(e);
  e.preventDefault();
  return undefined;
});

document.addEventListener("change", (e) => {
  if (e.target.id === "f_img") { addImages(e.target.files); e.target.value = ""; return; }
  if (e.target.name === "type" && e.target.form?.id === "edForm") switchType(e.target.value);
});

// Images uploaded moments ago aren't on the published site yet: fall back to the raw file on GitHub.
document.addEventListener("error", (e) => {
  const img = e.target;
  if (img instanceof HTMLImageElement && img.dataset.raw && img.src !== img.dataset.raw) img.src = img.dataset.raw;
}, true);

// Remember which tree branches are collapsed (only when no filter forces them open).
document.addEventListener("toggle", (e) => {
  const d = e.target;
  if (!(d instanceof HTMLDetailsElement) || !d.dataset.path || isFiltered()) return;
  if (d.open) state.collapsed.delete(d.dataset.path); else state.collapsed.add(d.dataset.path);
  savePrefs();
}, true);

document.addEventListener("dragover", (e) => { const d = e.target.closest?.("#drop"); if (d) { e.preventDefault(); d.classList.add("over"); } });
document.addEventListener("dragleave", (e) => { e.target.closest?.("#drop")?.classList.remove("over"); });
document.addEventListener("drop", (e) => {
  const d = e.target.closest?.("#drop");
  if (!d) return;
  e.preventDefault();
  d.classList.remove("over");
  addImages(e.dataTransfer.files);
});
document.addEventListener("paste", (e) => {
  if (state.mode !== "edit") return;
  const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith("image/"));
  if (files.length) { e.preventDefault(); addImages(files); }
});

$("#scrim").addEventListener("click", () => { if (state.mode === "view" || state.mode === "settings") close(); });

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.mode) {
    if (state.mode === "edit") leaveEditor(); else close();
  }
  if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) {
    e.preventDefault();
    $("#q").focus();
  }
});

window.addEventListener("hashchange", () => {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id && byId(id) && state.openId !== id) showItem(id);
});

let searchTimer;
$("#q").addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { state.q = e.target.value.trim(); renderList(); }, 120);
});
$("#sort").addEventListener("change", (e) => { state.sort = e.target.value; renderList(); });

boot();
