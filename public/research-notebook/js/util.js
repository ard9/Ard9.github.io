// Formatting, Markdown rendering, and small UI helpers.

export const $ = (s, root = document) => root.querySelector(s);

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Returns a normalized http(s) URL, or "" for anything else (javascript:, data:, ...). */
export function safeUrl(u) {
  const s = String(u || "").trim();
  if (!s) return "";
  try {
    const x = new URL(s.includes("://") ? s : "https://" + s);
    return ["http:", "https:"].includes(x.protocol) ? x.href : "";
  } catch { return ""; }
}

export const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

export function fmtDate(t) {
  if (!t) return "";
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export const time = (t) => new Date(t || 0).getTime() || 0;

export function parseCount(s) {
  const m = String(s || "").replace(/,/g, "").match(/([\d.]+)\s*(%|[kKmMbB])?/);
  if (!m) return 0;
  const mult = { k: 1e3, K: 1e3, m: 1e6, M: 1e6, b: 1e9, B: 1e9 }[m[2]] || 1;
  return parseFloat(m[1]) * mult || 0;
}

const BLOCKS = "p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, dd, figcaption";

/**
 * Markdown to sanitized HTML. Math is protected from the Markdown parser, then restored for MathJax.
 * Every text block gets dir="auto", so Persian paragraphs read right-to-left and English left-to-right.
 */
export function md(src) {
  const text = String(src || "").trim();
  if (!text) return "";
  const math = [];
  const guarded = text.replace(/\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$[^\s$](?:[^$\n]*?[^\s$])?\$/g, (m) => {
    math.push(m);
    return "MATHTOKEN" + (math.length - 1) + "END";
  });
  let html;
  try { html = window.marked ? window.marked.parse(guarded, { breaks: true }) : "<p>" + esc(guarded).replace(/\n/g, "<br>") + "</p>"; }
  catch { html = "<p>" + esc(guarded) + "</p>"; }
  html = window.DOMPurify ? window.DOMPurify.sanitize(html) : esc(text);
  html = html.replace(/MATHTOKEN(\d+)END/g, (_, i) => esc(math[+i]));
  const t = document.createElement("template");
  t.innerHTML = html;
  t.content.querySelectorAll(BLOCKS).forEach((el) => el.setAttribute("dir", "auto"));
  t.content.querySelectorAll("a").forEach((a) => { a.target = "_blank"; a.rel = "noopener noreferrer"; });
  return t.innerHTML;
}

/** Syntax highlighting and math typesetting for freshly rendered content. */
export function enhance(root) {
  if (window.hljs) root.querySelectorAll("pre code").forEach((el) => { try { window.hljs.highlightElement(el); } catch { /* ignore */ } });
  const run = () => { try { window.MathJax?.typesetPromise?.([root]).catch(() => {}); } catch { /* ignore */ } };
  if (window.MathJax?.typesetPromise) run();
  else setTimeout(() => window.MathJax?.typesetPromise && run(), 1500);
}

export function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("on"), 2600);
}

export async function copyText(text, nearEl) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied to clipboard");
  } catch {
    const target = nearEl?.closest("div")?.querySelector("pre, code, textarea");
    if (target) {
      const r = document.createRange();
      r.selectNodeContents(target);
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    }
    toast("Text selected. Press Ctrl+C or ⌘C to copy");
  }
}

export function firstAuthors(a) {
  const list = String(a || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!list.length) return "";
  return list.length > 2 ? list[0] + " et al." : list.join(", ");
}

export const fieldsOf = (it) => it.f || {};

export function familyPath(it) {
  const p = String(it.family || "").split("/").map((s) => s.trim()).filter(Boolean);
  return p.length ? p : ["Unsorted"];
}

export function metaLine(it) {
  const x = fieldsOf(it);
  if (it.type === "paper") return [firstAuthors(x.authors), [x.venue, x.year].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
  if (it.type === "dataset") return [x.task, x.modality, x.samples].filter(Boolean).join(" · ");
  return [x.complexity, x.requirements].filter(Boolean).join(" · ");
}
