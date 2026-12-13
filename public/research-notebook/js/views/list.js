// Filter rail, list view and tree view.
import { $, esc, fieldsOf, familyPath, fmtDate, metaLine, time } from "../util.js";
import { state, isFiltered } from "../state.js";
import { STATUSES, TYPES } from "../schema.js";

function haystack(it) {
  const x = fieldsOf(it);
  const feats = (x.features || []).map((r) => [r.name, r.dtype, r.desc].join(" ")).join(" ");
  const media = (it.media || []).map((m) => m.caption || m.title || "").join(" ");
  const values = Object.values(x).filter((v) => typeof v === "string" || typeof v === "number");
  return [it.title, it.family, it.summary, it.notes, (it.tags || []).join(" "), media, ...values, feats].join(" ").toLowerCase();
}

/** Items after filters and search. Uses server ranks when the latest search result matches the query. */
export function filtered() {
  const serverRanks = state.search && state.search.q === state.q ? state.search.ranks : null;
  const tokens = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (it) => !tokens.length || (serverRanks ? serverRanks.has(it.id) : tokens.every((t) => haystack(it).includes(t)));

  const list = state.items.filter((it) =>
    (state.type === "all" || it.type === state.type) &&
    (state.status === "all" || it.status === state.status) &&
    [...state.tags].every((t) => (it.tags || []).includes(t)) &&
    matches(it));

  if (serverRanks && tokens.length && state.view === "list") {
    return list.sort((a, b) => serverRanks.get(b.id) - serverRanks.get(a.id));
  }
  const s = state.sort;
  return list.sort((a, b) =>
    s === "old" ? time(a.createdAt) - time(b.createdAt) :
    s === "title" ? String(a.title).localeCompare(String(b.title)) :
    s === "year" ? (Number(fieldsOf(b).year) || 0) - (Number(fieldsOf(a).year) || 0) :
    time(b.createdAt) - time(a.createdAt));
}

export function renderRail() {
  const counts = { all: state.items.length };
  Object.keys(TYPES).forEach((t) => { counts[t] = state.items.filter((i) => i.type === t).length; });

  $("#typeFacet").innerHTML = [["all", "All entries"], ...Object.entries(TYPES).map(([k, v]) => [k, v.plural])]
    .map(([k, l]) => `<button class="fbtn" type="button" data-type="${k}" aria-pressed="${state.type === k}"><span class="dot ${k}"></span>${l}<span class="n">${counts[k]}</span></button>`).join("");

  $("#statusFacet").innerHTML = [["all", "Any status"], ...Object.entries(STATUSES)]
    .map(([k, l]) => `<button class="fbtn" type="button" data-status="${k}" aria-pressed="${state.status === k}">${l}<span class="n">${k === "all" ? state.items.length : state.items.filter((i) => i.status === k).length}</span></button>`).join("");

  const tagCount = {};
  state.items.forEach((i) => (i.tags || []).forEach((t) => { tagCount[t] = (tagCount[t] || 0) + 1; }));
  const tags = Object.keys(tagCount).sort((a, b) => tagCount[b] - tagCount[a] || a.localeCompare(b));
  $("#tagSec").hidden = !tags.length;
  $("#tagFacet").innerHTML = tags.map((t) => `<button class="tag" type="button" data-tag="${esc(t)}" aria-pressed="${state.tags.has(t)}" dir="auto">${esc(t)} <span>${tagCount[t]}</span></button>`).join("");

  $("#tally").textContent = Object.keys(TYPES).map((t) => `${counts[t]} ${TYPES[t].plural.toLowerCase()}`).join(" · ");
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === state.view)));
  $("#sort").hidden = state.view === "tree";
}

export function renderList() {
  const list = filtered();
  const el = $("#list");
  $("#notice").innerHTML = state.ready === "error" ? `<div class="notice">Couldn't load the notebook. Reload the page to try again.</div>` : "";
  $("#count").textContent = state.ready === "loading" ? "Loading entries…" : `${list.length} of ${state.items.length} entries`;
  if (state.ready === "loading") { el.innerHTML = ""; return; }

  if (!state.items.length) {
    el.className = "list";
    el.innerHTML = `<div class="empty"><strong>Your notebook is empty</strong><p>Papers, methods and datasets will appear here.</p>${state.canEdit ? `<button class="btn primary" type="button" data-act="new">+ Add the first entry</button>` : ""}</div>`;
    return;
  }
  if (!list.length) {
    el.className = "list";
    el.innerHTML = `<div class="empty"><strong>No matching entries</strong><p>Try fewer search words or clear a filter.</p><button class="btn" type="button" data-act="clear">Clear search and filters</button></div>`;
    return;
  }
  if (state.view === "tree") return renderTree(el, list);

  el.className = "list";
  el.innerHTML = list.map((it) => `
    <button class="row" type="button" data-open="${esc(it.id)}">
      <span class="chip ${it.type}">${TYPES[it.type]?.label || it.type}</span>
      <span class="main">
        <span class="title" dir="auto">${esc(it.title || "Untitled")}</span>
        ${metaLine(it) ? `<span class="meta" dir="auto">${esc(metaLine(it))}</span>` : ""}
        ${it.summary ? `<span class="sum" dir="auto">${esc(String(it.summary).replace(/[#*_`>$\\]/g, ""))}</span>` : ""}
        ${(it.tags || []).length ? `<span class="tags">${it.tags.map((t) => `<span class="tag" dir="auto">${esc(t)}</span>`).join("")}</span>` : ""}
      </span>
      <span class="when">${fmtDate(it.createdAt)}${it.status ? `<span class="status ${it.status}">${STATUSES[it.status] || ""}</span>` : ""}</span>
    </button>`).join("");
}

/* Tree view: built from each entry's family path ("PEFT / Additive / Adapter-based").
 * Branches and leaves keep the order in which entries were added. */
function renderTree(el, list) {
  const root = { kids: new Map(), items: [] };
  [...list].sort((a, b) => time(a.createdAt) - time(b.createdAt)).forEach((it) => {
    let node = root;
    familyPath(it).forEach((seg) => {
      if (!node.kids.has(seg)) node.kids.set(seg, { kids: new Map(), items: [] });
      node = node.kids.get(seg);
    });
    node.items.push(it);
  });

  const tally = (n) => {
    let total = n.items.length, done = n.items.filter((i) => i.status === "done").length;
    n.kids.forEach((k) => { const [t, d] = tally(k); total += t; done += d; });
    n.total = total; n.done = done;
    return [total, done];
  };
  tally(root);

  const leaf = (it) => {
    const done = it.status === "done";
    const label = done ? "Mark as queued" : "Mark as done";
    return `<div class="leaf${done ? " isdone" : ""}">
      ${state.canEdit
        ? `<button class="tick ${it.status || ""}" type="button" data-toggle="${esc(it.id)}" aria-label="${label}: ${esc(it.title)}" title="${label}">✓</button>`
        : `<span class="tick ro ${it.status || ""}" title="${STATUSES[it.status] || ""}" aria-hidden="true">✓</span>`}
      <span class="chip ${it.type}">${TYPES[it.type]?.label}</span>
      <button class="lt" type="button" data-open="${esc(it.id)}" dir="auto">${esc(it.title || "Untitled")}</button>
      <span class="ls">${it.status && !done ? STATUSES[it.status] : ""}</span></div>`;
  };

  const branch = (name, n, path, lvl) => {
    const pct = n.total ? Math.round((n.done / n.total) * 100) : 0;
    const open = isFiltered() || !state.collapsed.has(path);
    return `<details class="lvl${Math.min(lvl, 3)}" data-path="${esc(path)}" ${open ? "open" : ""}>
      <summary><span class="car">▶</span><span class="bn" dir="auto">${esc(name)}</span>
        <span class="prog"><span>${n.done}/${n.total}</span><span class="pb"><i style="width:${pct}%"></i></span></span></summary>
      <div class="kids">${n.items.map(leaf).join("")}${[...n.kids].map(([k, c]) => branch(k, c, `${path}/${k}`, lvl + 1)).join("")}</div>
    </details>`;
  };

  el.className = "tree";
  el.innerHTML = root.items.map(leaf).join("") + [...root.kids].map(([k, c]) => branch(k, c, k, 0)).join("");
}
