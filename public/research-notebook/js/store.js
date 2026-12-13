// Data access. Visitors read the published data/items.json. In edit mode, reads and writes go
// through the GitHub Contents API with the owner's fine-grained token, so every change is a commit.
import { DATA_FILE, MEDIA_DIR, REPO } from "./config.js";

const TOKEN_KEY = "rn.github.token";
const API = "https://api.github.com";

export class StoreError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/* ---------- Token (kept only in this browser) ---------- */

export function getToken() {
  try { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}

export function saveToken(token, remember) {
  try {
    clearToken();
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch { /* storage unavailable: token lives only for this page load */ }
}

export function clearToken() {
  try { sessionStorage.removeItem(TOKEN_KEY); localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

export const isRemembered = () => { try { return Boolean(localStorage.getItem(TOKEN_KEY)); } catch { return false; } };

/* ---------- Encoding helpers (UTF-8 safe base64) ---------- */

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function base64ToUtf8(b64) {
  const bin = atob(b64.replace(/\s/g, ""));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] || "");
    r.onerror = () => reject(new StoreError("Couldn't read the file."));
    r.readAsDataURL(file);
  });
}

/* ---------- GitHub API ---------- */

const repoPath = (rel) => `${REPO.dir}/${rel}`.split("/").map(encodeURIComponent).join("/");

async function gh(method, path, body, token = getToken()) {
  const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(`${API}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  } catch {
    throw new StoreError("Can't reach GitHub. Check your connection and try again.", 0);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = {
      401: "GitHub rejected the token. It may be expired or revoked. Connect again with a new token.",
      403: "The token can't write to this repository. Give it Contents: Read and write on Ard9.github.io.",
      404: "GitHub couldn't find the file or repository. Check that the token has access to Ard9.github.io."
    }[res.status] || data?.message || `GitHub request failed (${res.status}).`;
    throw new StoreError(msg, res.status);
  }
  return data;
}

const contentsUrl = (rel) => `/repos/${REPO.owner}/${REPO.name}/contents/${repoPath(rel)}`;

async function readFile(rel) {
  const meta = await gh("GET", `${contentsUrl(rel)}?ref=${encodeURIComponent(REPO.branch)}`);
  let b64 = meta.content;
  // Files over 1 MB come back without content; fetch them as a blob instead.
  if (!b64 || meta.encoding === "none") {
    const blob = await gh("GET", `/repos/${REPO.owner}/${REPO.name}/git/blobs/${meta.sha}`);
    b64 = blob.content;
  }
  return { sha: meta.sha, text: base64ToUtf8(b64) };
}

function parseData(text) {
  const data = JSON.parse(text);
  return Array.isArray(data) ? data : Array.isArray(data.items) ? data.items : [];
}

function serialize(items) {
  return JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), items }, null, 1) + "\n";
}

/* ---------- Public API ---------- */

/** Checks the token can read the data file. Write access is confirmed on the first save. */
export async function verifyToken(token) {
  await gh("GET", `${contentsUrl(DATA_FILE)}?ref=${encodeURIComponent(REPO.branch)}`, null, token);
}

/** Visitors: the published file. Editors: the latest committed file (the site rebuild can lag). */
export async function loadItems({ live = false } = {}) {
  if (live && getToken()) return parseData((await readFile(DATA_FILE)).text);
  const res = await fetch(`${DATA_FILE}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new StoreError("Couldn't load the notebook data.", res.status);
  return parseData(await res.text());
}

/**
 * Applies `change(items) => items` to the latest committed data and commits it.
 * Retries when someone else committed in between, so changes are never overwritten.
 */
export async function updateItems(change, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { sha, text } = await readFile(DATA_FILE);
    const next = change(parseData(text));
    try {
      await gh("PUT", contentsUrl(DATA_FILE), {
        message, content: utf8ToBase64(serialize(next)), sha, branch: REPO.branch
      });
      return next;
    } catch (err) {
      if (err.status !== 409 && err.status !== 422) throw err;
    }
  }
  throw new StoreError("The data changed on GitHub while saving. Reload the page and try again.", 409);
}

/** Uploads an image to media/<year>/<random>.<ext>; returns its path relative to the site folder. */
export async function uploadImage(file) {
  const ext = { "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp" }[file.type];
  if (!ext) throw new StoreError("Only PNG, JPEG, GIF and WebP images are supported.");
  const rel = `${MEDIA_DIR}/${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
  await gh("PUT", contentsUrl(rel), {
    message: `notebook: add image ${rel.split("/").pop()}`, content: await fileToBase64(file), branch: REPO.branch
  });
  return rel;
}

/** Deletes an uploaded image. Failures are ignored; an orphaned image does no harm. */
export async function deleteImage(rel) {
  if (!isMediaPath(rel)) return;
  try {
    const meta = await gh("GET", `${contentsUrl(rel)}?ref=${encodeURIComponent(REPO.branch)}`);
    await gh("DELETE", contentsUrl(rel), { message: `notebook: remove image ${rel.split("/").pop()}`, sha: meta.sha, branch: REPO.branch });
  } catch { /* ignore */ }
}

/** Only paths inside media/ are treated as images, so stored data can't point anywhere else. */
export const isMediaPath = (p) => /^media\/[\w-]+\/[\w-]+\.(png|jpe?g|gif|webp)$/i.test(String(p || ""));
