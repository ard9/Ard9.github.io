// Shared client state and per-browser preferences.

export const state = {
  canEdit: false,            // true when a GitHub token is connected in this browser
  items: [],
  ready: "loading",          // loading | ready | error
  q: "",
  search: null,              // unused on the static site (search runs in the browser)
  type: "all",
  status: "all",
  tags: new Set(),
  sort: "new",
  view: "list",              // list | tree
  collapsed: new Set(),      // collapsed tree paths
  openId: null,
  mode: null,                // view | edit | settings
  confirmDel: false
};

export const byId = (id) => state.items.find((i) => i.id === id);

export function upsertItem(item) {
  const i = state.items.findIndex((x) => x.id === item.id);
  if (i > -1) state.items[i] = item; else state.items.push(item);
}

export const isFiltered = () => Boolean(state.q || state.status !== "all" || state.type !== "all" || state.tags.size);

export function loadPrefs() {
  try {
    const v = localStorage.getItem("rn.view");
    if (v === "tree" || v === "list") state.view = v;
    const c = JSON.parse(localStorage.getItem("rn.collapsed") || "[]");
    if (Array.isArray(c)) state.collapsed = new Set(c);
  } catch { /* storage unavailable */ }
}

export function savePrefs() {
  try {
    localStorage.setItem("rn.view", state.view);
    localStorage.setItem("rn.collapsed", JSON.stringify([...state.collapsed]));
  } catch { /* storage unavailable */ }
}
