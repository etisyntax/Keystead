/*
  Recently viewed homes, kept in this browser (localStorage).
  No database needed, works before sign in, and stays private to the device.
  Browser storage can be missing or full, so every call is wrapped in try/catch.
*/
const KEY = "keystead:recently-viewed";
const MAX = 12;

export function readRecentlyViewed(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const ids = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function rememberViewed(id: string) {
  try {
    const ids = [id, ...readRecentlyViewed().filter((existing) => existing !== id)].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Storage unavailable (private mode, full): skip quietly.
  }
}

export function clearRecentlyViewed() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
