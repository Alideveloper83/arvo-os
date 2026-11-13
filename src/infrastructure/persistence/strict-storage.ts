import { isBrowser } from "./storage";

/**
 * Strict Web Storage reads for the versioned registry cutover (Task 001B).
 *
 * The best-effort `readJSON` collapses absence, corruption and a blocked store
 * into one fallback, which lets initialization seed over unresolved data. These
 * helpers keep the four outcomes distinct so the registry can refuse to guess:
 * missing, ok, corrupt (present but not JSON) and blocked (the store threw).
 * This module is the only place the cutover touches localStorage.
 */
export type RawReadResult =
  | { status: "missing" }
  | { status: "ok"; raw: string }
  | { status: "blocked" };

export function readRawStrict(key: string): RawReadResult {
  if (!isBrowser()) return { status: "missing" };
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? { status: "missing" } : { status: "ok", raw };
  } catch {
    return { status: "blocked" };
  }
}

export type ParsedReadResult<T> =
  | { status: "missing" }
  | { status: "ok"; value: T }
  | { status: "corrupt" }
  | { status: "blocked" };

export function readParsedStrict<T>(key: string): ParsedReadResult<T> {
  const result = readRawStrict(key);
  if (result.status !== "ok") return result;
  try {
    return { status: "ok", value: JSON.parse(result.raw) as T };
  } catch {
    return { status: "corrupt" };
  }
}

/** Reports whether the write landed; a quota/blocked store returns false. */
export function writeRawStrict(key: string, value: string): boolean {
  if (!isBrowser()) return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Read-after-write verification: the stored bytes must equal what we wrote. */
export function readBackEquals(key: string, value: string): boolean {
  const result = readRawStrict(key);
  return result.status === "ok" && result.raw === value;
}