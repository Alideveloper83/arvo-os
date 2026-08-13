import { RECENT_KEY, HISTORY_KEY, MAX_RECENTS, type Recent } from "../types";

export function loadJSON<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
export function pushRecent(r: Recent) {
  const list = loadJSON<Recent[]>(RECENT_KEY, []).filter((x) => x.id !== r.id);
  localStorage.setItem(RECENT_KEY, JSON.stringify([r, ...list].slice(0, MAX_RECENTS)));
}
export function pushHistory(id: string) {
  const list = loadJSON<string[]>(HISTORY_KEY, []).filter((x) => x !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify([id, ...list].slice(0, 20)));
}
