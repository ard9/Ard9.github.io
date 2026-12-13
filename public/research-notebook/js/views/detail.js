// Read-only view of one entry, plus BibTeX generation.
import { $, enhance, esc, familyPath, fieldsOf, fmtDate, hostOf, md, metaLine, parseCount, safeUrl } from "../util.js";
import { byId, state } from "../state.js";
import { STATUSES, TYPES } from "../schema.js";
import { rawUrl } from "../config.js";
import { isMediaPath } from "../store.js";
import { setSheet } from "./sheet.js";

const kvRow = (label, val) => (val ? `<dt>${label}</dt><dd dir="auto">${val}</dd>` : "");
const section = (label, html) => (html ? `<section class="sec"><h4>${label}</h4>${html}</section>` : "");
const mdSec = (label, src) => { const h = md(src); return h ? section(label, `<div class="md">${h}</div>`) : ""; };

function link(u, text) {
  const s = safeUrl(u);
  return s ? `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${esc(text || s)}</a>` : esc(text || u);
}

export function bibtex(it) {
  const x = fieldsOf(it);
  const authors = String(x.authors || "").split(",").map((s) => s.trim()).filter(Boolean);
  const last = (authors[0] || "anon").split(/\s+/).pop().toLowerCase().replace(/[^a-z]/g, "") || "anon";
  const word = (String(it.title || "").toLowerCase().match(/[a-z]{4,}/) || ["paper"])[0];
  const venue = String(x.venue || "").trim();
  const kind = !venue ? "misc" : /journal|transactions|letters|review|magazine/i.test(venue) ? "article" : "inproceedings";
  const lines = [["title", `{${it.title || ""}}`], ["author", authors.join(" and ")], ["year", x.year]];
  if (kind === "article") lines.push(["journal", venue]);
  if (kind === "inproceedings") lines.push(["booktitle", venue]);
  if (x.doi) lines.push(["doi", x.doi]);
  if (x.arxiv) lines.push(["eprint", x.arxiv], ["archivePrefix", "arXiv"]);
  if (it.url) lines.push(["url", it.url]);
  const body = lines.filter(([, v]) => v).map(([k, v]) => `  ${k.padEnd(13)}= {${v}}`).join(",\n");
  return `@${kind}{${last}${x.year || ""}${word},\n${body}\n}`;
}

function relatedOf(it) {
  const out = (it.links || []).map(byId).filter(Boolean).map((item) => ({ item, dir: "linked" }));
  state.items.forEach((o) => {
    if (o.id !== it.id && (o.links || []).includes(it.id) && !out.some((x) => x.item.id === o.id)) out.push({ item: o, dir: "links here" });
  });
  return out;
}

function mediaSec(it) {
  const imgs = (it.media || []).filter((m) => m.kind === "image" && isMediaPath(m.path));
  const vids = (it.media || []).filter((m) => m.kind === "video" && safeUrl(m.url));
  if (!imgs.length && !vids.length) return "";
  const gallery = imgs.length ? `<div class="gallery">${imgs.map((m) => `<figure>
      <a class="im" href="${esc(m.path)}" target="_blank" rel="noopener"><img src="${esc(m.path)}" data-raw="${esc(rawUrl(m.path))}" alt="${esc(m.caption || it.title)}" loading="lazy"></a>
      ${m.caption ? `<figcaption dir="auto">${esc(m.caption)}</figcaption>` : ""}</figure>`).join("")}</div>` : "";
  const videos = vids.length ? `<div class="vids">${vids.map((m) => {
    const u = safeUrl(m.url);
    return `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span class="play">▶</span><span class="vt" dir="auto">${esc(m.title || hostOf(u) || "Video")}</span><span class="vd">${esc(hostOf(u))}</span></a>`;
  }).join("")}</div>` : "";
  return section(`Media <span class="mono">(${imgs.length + vids.length})</span>`, gallery + videos);
}

function typeBody(it) {
  const x = fieldsOf(it);
  if (it.type === "paper") {
    return mdSec("Summary", it.summary) + mdSec("Problem", x.problem) + mdSec("Approach", x.approach)
      + mdSec("Results & metrics", x.results) + mdSec("Limitations", x.limitations);
  }
  if (it.type === "method") {
    return mdSec("Summary", it.summary) + mdSec("Problem it solves", x.problem) + mdSec("Steps", x.steps)
      + mdSec("When to use", x.whenToUse) + mdSec("When not to use", x.whenNot)
      + mdSec("Strengths", x.pros) + mdSec("Weaknesses", x.cons) + mdSec("Code", x.code);
  }
  let body = mdSec("Summary", it.summary);
  const splits = [["Train", x.splitTrain], ["Validation", x.splitVal], ["Test", x.splitTest]].filter(([, v]) => v);
  if (splits.length) {
    const nums = splits.map(([, v]) => parseCount(v));
    const total = nums.reduce((a, b) => a + b, 0);
    const bar = total > 0 ? `<div class="splits" role="img" aria-label="Split proportions">${splits.map(([l], i) => `<div class="s${i}" style="flex:${Math.max(nums[i] / total, 0.04)}">${l}</div>`).join("")}</div>` : "";
    body += section("Splits", bar + `<div class="splitlegend">${splits.map(([l, v], i) => `<span>${l}: ${esc(v)}${total > 0 ? ` (${((nums[i] / total) * 100).toFixed(1)}%)` : ""}</span>`).join("")}</div>`);
  }
  const feats = (x.features || []).filter((r) => r.name || r.desc);
  if (feats.length) {
    body += section(`Features <span class="mono">(${feats.length})</span>`, `<div class="tablewrap"><table class="feat"><thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead><tbody>${feats.map((r) => `<tr><td class="mono">${esc(r.name)}</td><td class="mono dtype">${esc(r.dtype)}</td><td dir="auto">${esc(r.desc)}</td></tr>`).join("")}</tbody></table></div>`);
  }
  return body + mdSec("Labels / classes", x.labels) + mdSec("How it was collected", x.collection)
    + mdSec("Preprocessing", x.preprocessing) + mdSec("Known issues & bias", x.issues) + mdSec("Baselines", x.baselines);
}

export function renderDetail() {
  const it = byId(state.openId);
  if (!it) return;
  const x = fieldsOf(it);

  const close = `<button class="btn sm ghost" type="button" data-act="close" aria-label="Close">✕</button>`;
  const top = !state.canEdit
    ? `<span class="chip ${it.type}">${TYPES[it.type]?.label}</span><span class="sp"></span>${close}`
    : state.confirmDel
      ? `<div class="confirm">Delete “${esc(it.title)}” for good?<button class="btn sm danger solid" type="button" data-act="del-yes">Delete</button><button class="btn sm" type="button" data-act="del-no">Keep</button></div><span class="sp"></span>`
      : `<span class="chip ${it.type}">${TYPES[it.type]?.label}</span><span class="sp"></span>
       ${it.status === "done" ? `<button class="btn sm" type="button" data-act="undone">Mark queued</button>` : `<button class="btn sm primary" type="button" data-act="done">✓ Mark done</button>`}
       <button class="btn sm" type="button" data-act="edit">Edit</button>
       <button class="btn sm danger" type="button" data-act="del">Delete</button>
       ${close}`;

  let kv = "";
  if (it.type === "paper") {
    kv = kvRow("Authors", esc(x.authors)) + kvRow("Venue", esc([x.venue, x.year].filter(Boolean).join(", ")))
      + kvRow("arXiv", x.arxiv ? link(`https://arxiv.org/abs/${encodeURIComponent(x.arxiv)}`, x.arxiv) : "")
      + kvRow("DOI", x.doi ? link(`https://doi.org/${x.doi}`, x.doi) : "") + kvRow("Code", x.code ? link(x.code) : "");
  } else if (it.type === "method") {
    kv = kvRow("Complexity", x.complexity ? `<span class="mono">${esc(x.complexity)}</span>` : "") + kvRow("Requires", esc(x.requirements));
  } else {
    kv = kvRow("Task", esc(x.task)) + kvRow("Modality", esc(x.modality)) + kvRow("Format", esc(x.format)) + kvRow("Samples", esc(x.samples))
      + kvRow("On disk", esc(x.sizeOnDisk)) + kvRow("License", esc(x.license)) + kvRow("Source", esc(x.source));
  }
  kv += kvRow("Family", it.family ? esc(familyPath(it).join(" › ")) : "") + kvRow("Link", it.url ? link(it.url) : "")
    + kvRow("Status", it.status ? `<span class="status ${it.status}">${STATUSES[it.status]}</span>` : "") + kvRow("Added", fmtDate(it.createdAt));

  let body = typeBody(it) + mdSec("My notes", it.notes) + mediaSec(it);
  if (it.type === "paper") body += section("BibTeX", `<div class="bib"><pre>${esc(bibtex(it))}</pre><button class="btn sm" type="button" data-act="copybib">Copy</button></div>`);
  const rel = relatedOf(it);
  if (rel.length) {
    body += section("Related entries", `<div class="rel">${rel.map(({ item, dir }) => `<button type="button" data-open="${esc(item.id)}"><span class="chip ${item.type}">${TYPES[item.type]?.label}</span><span class="rt" dir="auto">${esc(item.title)}</span><span class="dir">${dir}</span></button>`).join("")}</div>`);
  }

  setSheet(top, `<h2 class="d-title" dir="auto">${esc(it.title || "Untitled")}</h2>
    ${metaLine(it) ? `<div class="d-sub" dir="auto">${esc(metaLine(it))}</div>` : ""}
    ${(it.tags || []).length ? `<div class="tagcloud">${it.tags.map((t) => `<span class="tag" dir="auto">${esc(t)}</span>`).join("")}</div>` : ""}
    <dl class="kv">${kv}</dl>${body}`);
  enhance($("#sheetBody"));
}
