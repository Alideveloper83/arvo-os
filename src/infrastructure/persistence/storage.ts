/**
 * Low-level, SSR-safe Web Storage access. This is the only module in the app
 * that touches `window.localStorage` or `window.sessionStorage`; every other
 * layer goes through it, either directly or via the React-facing
 * `usePersistedState` wrapper.
 */
export const isBrowser = () => typeof window !== "undefined";

export function readJSON<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage disabled — persistence is best-effort.
  }
}

/**
 * Same as `writeJSON`, but reports whether the write actually landed so
 * callers can avoid claiming success when storage failed (quota, private
 * mode). Used by domains that surface honest mutation feedback.
 */
export function writeJSONStrict(key: string, value: unknown): boolean {
  if (!isBrowser()) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(key: string): void {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage disabled — nothing to clean up.
  }
}

/**
 * Session-scoped JSON, for values that belong to the tab that wrote them: they
 * must survive that tab's reloads and reach no other tab. `sessionStorage` is the
 * only browser store with exactly that lifetime, so it is the one place a draft
 * buffer may live. Best-effort like the localStorage helpers — a blocked store is
 * the browser's problem, and callers keep working from memory.
 */
export function readSessionJSON<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = sessionStorage.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeSessionJSON(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage disabled — the in-memory copy stays authoritative.
  }
}

export function removeSession(key: string): void {
  if (!isBrowser()) return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Storage disabled — nothing to clean up.
  }
}

/**
 * Raw-string accessors, for values that are stored unencoded (the theme flag
 * predates the JSON helpers and is read by its literal value).
 */
export function readString(key: string, fallback: string): string {
  if (!isBrowser()) return fallback;
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeString(key: string, value: string): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Quota exceeded or storage disabled — persistence is best-effort.
  }
}
