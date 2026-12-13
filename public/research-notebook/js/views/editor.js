// Create and edit form, including the dataset feature table and media (images + video links).
import { $, esc, familyPath, fieldsOf, safeUrl, toast } from "../util.js";
import { state } from "../state.js";
import { FIELDS, STATUSES, TYPES } from "../schema.js";
import { deleteImage, isMediaPath, uploadImage } from "../store.js";
import { MAX_IMAGE_MB, rawUrl } from "../config.js";
import { setSheet } from "./sheet.js";

// Editor-local draft state.
const draft = {
  type: "paper",
  media: [],                 // [{kind:"image", path, caption, preview?, uploading?} | {kind:"video", url, title}]
  original: [],              // image paths the entry had when editing started
  uploadedThisSession: new Set()
};

const blank = () => ({ type: draft.type, tags: [], links: [], status: "queued", f: {}, media: [] });

function families() {
  const set = new Set();
  state.items.forEach((i) => {
    if (!i.family) return;
    const p = familyPath(i);
    for (let k = 1; k <= p.length; k++) set.add(p.slice(0, k).join(" / "));
  });
  return [...set].sort();
}

function featRow(r) {
  return `<div class="featrow">
    <input class="mono" placeholder="name" aria-label="Feature name" value="${esc(r.name)}" data-fk="name" dir="auto">
    <input class="mono" placeholder="type" aria-label="Feature type" value="${esc(r.dtype)}" data-fk="dtype" dir="auto">
    <input class="fdesc" placeholder="description" aria-label="Feature description" value="${esc(r.desc)}" data-fk="desc" dir="auto">
    <button class="xbtn" type="button" data-act="rmfeat" aria-label="Remove feature">×</button></div>`;
}

function fieldHtml([key, label, kind, opt = {}], val) {
  const id = `f_${key}`;
  const hint = opt.hint ? `<span class="hint">${esc(opt.hint)}</span>` : "";
  if (kind === "features") {
    const rows = val && val.length ? val : [{ name: "", dtype: "", desc: "" }];
    return `<div class="fld full"><label>Features</label><span class="hint">One row per column or field: name, data type, what it means.</span>
      <div class="featedit" id="featEdit">${rows.map(featRow).join("")}</div>
      <div><button class="btn sm" type="button" data-act="addfeat">+ Add feature</button></div></div>`;
  }
  let input;
  if (kind === "md" || kind === "code") input = `<textarea id="${id}" name="${key}" class="${kind === "code" ? "code" : ""}" dir="${kind === "code" ? "ltr" : "auto"}">${esc(val)}</textarea>`;
  else if (kind === "select") input = `<select id="${id}" name="${key}"><option value="">—</option>${opt.options.map((o) => `<option ${o === val ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  else input = `<input id="${id}" name="${key}" type="${kind === "number" ? "number" : "text"}" ${kind === "url" ? 'inputmode="url" dir="ltr"' : 'dir="auto"'} value="${esc(val)}">`;
  return `<div class="fld${opt.full ? " full" : ""}"><label for="${id}">${label}</label>${input}${hint}</div>`;
}

export function renderEditor(item) {
  const it = item || blank();
  draft.type = it.type;
  const x = fieldsOf(it);
  const others = state.items.filter((o) => o.id !== it.id).sort((a, b) => String(a.title).localeCompare(String(b.title)));
  const closeAct = item ? "cancel-edit" : "close";

  const top = `<strong style="font-family:var(--f-display);font-size:17px">${item ? "Edit entry" : "New entry"}</strong><span class="sp"></span>
    <button class="btn sm ghost" type="button" data-act="${closeAct}" aria-label="Close">✕</button>`;

  const typePick = item ? "" : `<div class="typepick" role="radiogroup" aria-label="Entry type">${Object.entries(TYPES).map(([k, v]) =>
    `<label><input type="radio" name="type" value="${k}" ${k === it.type ? "checked" : ""}><span><span class="chip ${k}">${v.label}</span></span><small>${v.hint}</small></label>`).join("")}</div>`;

  const body = `<form class="ed" id="edForm" novalidate>
    ${typePick}
    <fieldset><legend>Basics</legend>
      <div class="fld full"><label for="f_title">Title</label><input id="f_title" name="title" value="${esc(it.title)}" required dir="auto"></div>
      <div class="fld full"><label for="f_summary">Summary</label><textarea id="f_summary" name="summary" dir="auto">${esc(it.summary)}</textarea><span class="hint">Markdown supported. Math with $…$ or $$…$$.</span></div>
      <div class="fld"><label for="f_tags">Tags</label><input id="f_tags" name="tags" value="${esc((it.tags || []).join(", "))}" dir="auto"><span class="hint">Comma-separated</span></div>
      <div class="fld"><label for="f_status">Status</label><select id="f_status" name="status">${Object.entries(STATUSES).map(([k, v]) => `<option value="${k}" ${k === it.status ? "selected" : ""}>${v}</option>`).join("")}</select></div>
      <div class="fld full"><label for="f_url">Link</label><input id="f_url" name="url" inputmode="url" dir="ltr" value="${esc(it.url)}" placeholder="https://"></div>
      <div class="fld full"><label for="f_family">Family</label><input id="f_family" name="family" list="familyList" dir="auto" value="${esc(it.family)}" placeholder="e.g. PEFT / Reparameterized / LoRA derivatives">
        <datalist id="familyList">${families().map((p) => `<option value="${esc(p)}"></option>`).join("")}</datalist>
        <span class="hint">Where the entry sits in the Tree view. Separate levels with “/”.</span></div>
    </fieldset>
    <fieldset><legend>${TYPES[it.type].label} details</legend>${FIELDS[it.type].map((d) => fieldHtml(d, x[d[0]])).join("")}</fieldset>
    <fieldset><legend>Media</legend>
      <div class="fld full"><label>Images</label>
        <div class="drop" id="drop"><span>Drop images here, paste with Ctrl+V or ⌘V, or</span><label class="btn sm" for="f_img">Choose images</label><input id="f_img" type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple></div>
        <div class="medit" id="imgEdit"></div></div>
      <div class="fld full"><label>Video links</label><span class="hint">YouTube, Vimeo, a talk or a course video. Opens in a new tab.</span>
        <div class="medit" id="vidEdit"></div>
        <div><button class="btn sm" type="button" data-act="addvid">+ Add video link</button></div></div>
    </fieldset>
    <fieldset><legend>Notes & links</legend>
      <div class="fld full"><label for="f_notes">My notes</label><textarea id="f_notes" name="notes" dir="auto">${esc(it.notes)}</textarea><span class="hint">Your own takeaways, ideas and questions.</span></div>
      <div class="fld full"><label>Related entries</label>${others.length
        ? `<div class="linkpick">${others.map((o) => `<label><input type="checkbox" name="links" value="${esc(o.id)}" ${(it.links || []).includes(o.id) ? "checked" : ""}><span class="chip ${o.type}">${TYPES[o.type]?.label}</span><span class="t" dir="auto">${esc(o.title)}</span></label>`).join("")}</div>`
        : `<span class="hint">Entries you add later can be linked here, e.g. a paper to the dataset it uses.</span>`}</div>
    </fieldset>
    <div class="formerr" id="formErr" role="alert"></div>
    <div class="formfoot"><button class="btn" type="button" data-act="${closeAct}">Cancel</button><button class="btn primary" type="submit" id="saveBtn">${item ? "Save changes" : "Add entry"}</button></div>
  </form>`;

  setSheet(top, body);
  renderMediaEdit();
  $("#sheetBody").scrollTop = 0;
}

/** Starts editing: copies the item's media into the draft. */
export function beginEdit(item) {
  draft.media = (item?.media || []).map((m) => ({ ...m }));
  draft.original = draft.media.filter((m) => m.kind === "image").map((m) => m.path);
  draft.uploadedThisSession.clear();
  if (item) draft.type = item.type;
}

/** Deletes images uploaded during an editing session that was cancelled. */
export function discardUploads() {
  draft.uploadedThisSession.forEach((p) => deleteImage(p));
  draft.uploadedThisSession.clear();
}

/** After a successful save: forget this session's uploads and delete images the entry no longer uses. */
export function commitUploads(savedItem) {
  const keep = new Set((savedItem?.media || []).filter((m) => m.kind === "image").map((m) => m.path));
  draft.original.filter((p) => !keep.has(p)).forEach((p) => deleteImage(p));
  draft.uploadedThisSession.clear();
  draft.original = [...keep];
}

export function syncMediaInputs() {
  document.querySelectorAll("#imgEdit .mrow, #vidEdit .mrow").forEach((r) => {
    const m = draft.media[+r.dataset.i];
    if (!m) return;
    if (m.kind === "image") m.caption = r.querySelector('[data-mk="caption"]').value.trim();
    else {
      m.title = r.querySelector('[data-mk="title"]').value.trim();
      m.url = r.querySelector('[data-mk="url"]').value.trim();
    }
  });
}

export function renderMediaEdit() {
  const ie = $("#imgEdit"), ve = $("#vidEdit");
  if (!ie) return;
  ie.innerHTML = draft.media.map((m, i) => (m.kind !== "image" ? "" : `<div class="mrow" data-i="${i}">
      ${m.uploading ? `<span class="hint">Uploading…</span>` : `<img src="${esc(m.preview || m.path)}" data-raw="${esc(rawUrl(m.path))}" alt="">`}
      <input data-mk="caption" placeholder="Caption (optional)" aria-label="Image caption" value="${esc(m.caption)}" dir="auto">
      <button class="xbtn" type="button" data-rmmedia="${i}" aria-label="Remove image">×</button></div>`)).join("");
  ve.innerHTML = draft.media.map((m, i) => (m.kind !== "video" ? "" : `<div class="mrow v" data-i="${i}">
      <input data-mk="title" placeholder="Title, e.g. Author's talk" aria-label="Video title" value="${esc(m.title)}" dir="auto">
      <input class="vurl" data-mk="url" inputmode="url" dir="ltr" placeholder="https://youtube.com/…" aria-label="Video link" value="${esc(m.url)}">
      <button class="xbtn" type="button" data-rmmedia="${i}" aria-label="Remove video">×</button></div>`)).join("");
}

export function addVideoRow() {
  syncMediaInputs();
  draft.media.push({ kind: "video", url: "", title: "" });
  renderMediaEdit();
  const rows = $("#vidEdit").querySelectorAll(".mrow");
  rows[rows.length - 1]?.querySelector("input").focus();
}

export function removeMedia(index) {
  syncMediaInputs();
  const [m] = draft.media.splice(index, 1);
  // Uploads from this session are deleted now; images saved earlier are deleted when the entry is saved.
  if (m?.kind === "image" && m.path && draft.uploadedThisSession.has(m.path)) {
    draft.uploadedThisSession.delete(m.path);
    deleteImage(m.path);
  }
  renderMediaEdit();
}

export async function addImages(files) {
  const list = [...files].filter((f) => f.type.startsWith("image/"));
  if (!list.length) return;
  syncMediaInputs();
  for (const file of list) {
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) { toast(`Images must be ${MAX_IMAGE_MB} MB or smaller`); continue; }
    const m = { kind: "image", path: "", caption: "", uploading: true };
    draft.media.push(m);
    renderMediaEdit();
    try {
      m.path = await uploadImage(file);
      m.preview = URL.createObjectURL(file);
      delete m.uploading;
      draft.uploadedThisSession.add(m.path);
    } catch (err) {
      draft.media = draft.media.filter((x) => x !== m);
      toast(err.message || "Couldn't upload the image. Try again.");
    }
    syncMediaInputs();
    renderMediaEdit();
  }
}

export const isUploading = () => draft.media.some((m) => m.uploading);

/** Reads the form into an item object (without id for new items). */
export function collect(prev) {
  const form = $("#edForm");
  const fd = new FormData(form);
  const type = prev ? prev.type : fd.get("type") || draft.type;
  const f = {};
  FIELDS[type].forEach(([k, , kind]) => {
    if (kind === "features") {
      f.features = [...form.querySelectorAll(".featrow")].map((r) => ({
        name: r.querySelector('[data-fk="name"]').value.trim(),
        dtype: r.querySelector('[data-fk="dtype"]').value.trim(),
        desc: r.querySelector('[data-fk="desc"]').value.trim()
      })).filter((r) => r.name || r.dtype || r.desc);
      return;
    }
    const v = String(fd.get(k) ?? "").trim();
    if (v) f[k] = kind === "number" ? Number(v) : v;
  });
  syncMediaInputs();
  return {
    ...(prev ? { id: prev.id } : {}),
    type,
    title: String(fd.get("title") || "").trim(),
    summary: String(fd.get("summary") || "").trim(),
    tags: [...new Set(String(fd.get("tags") || "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))],
    status: fd.get("status") || "queued",
    url: String(fd.get("url") || "").trim(),
    notes: String(fd.get("notes") || "").trim(),
    family: String(fd.get("family") || "").split("/").map((s) => s.trim()).filter(Boolean).join(" / "),
    links: fd.getAll("links").map(String),
    media: draft.media
      .filter((m) => (m.kind === "image" && isMediaPath(m.path)) || (m.kind === "video" && safeUrl(m.url)))
      .map((m) => (m.kind === "image"
        ? { kind: "image", path: m.path, caption: m.caption || "" }
        : { kind: "video", url: safeUrl(m.url), title: m.title || "" })),
    f
  };
}

/** Switching type in a new entry keeps the basics typed so far. */
export function switchType(newType) {
  const keep = collect(null);
  draft.type = newType;
  renderEditor(null);
  const form = $("#edForm");
  form.querySelector(`input[name="type"][value="${newType}"]`).checked = true;
  const el = (n) => form.elements.namedItem(n);
  el("title").value = keep.title;
  el("summary").value = keep.summary;
  el("tags").value = keep.tags.join(", ");
  el("status").value = keep.status;
  el("url").value = keep.url;
  el("notes").value = keep.notes;
  el("family").value = keep.family;
  form.querySelectorAll('input[name="links"]').forEach((c) => { c.checked = keep.links.includes(c.value); });
}
