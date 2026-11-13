/**
 * Web Locks coordination for the versioned registry (Task 001B).
 *
 * Every cooperating registry writer serializes through one exclusive lock so a
 * read-modify-write cycle cannot interleave with another tab's. The lock is
 * advisory: it only binds code that asks for it, which is why the authoritative
 * document lives under a new key that pre-cutover tabs never write. Environments
 * without the API fail closed — callers must check `locksAvailable()` and refuse
 * to write rather than fall back to an uncoordinated mutation.
 */
export interface ExclusiveLockManager {
  request(name: string, options: { mode: "exclusive" }, callback: () => Promise<unknown>): Promise<unknown>;
}

export function getLockManager(): ExclusiveLockManager | null {
  if (typeof navigator === "undefined") return null;
  const locks = (navigator as Navigator & { locks?: ExclusiveLockManager }).locks;
  return locks && typeof locks.request === "function" ? locks : null;
}

export function locksAvailable(): boolean {
  return getLockManager() !== null;
}

export async function withExclusiveLock<T>(name: string, fn: () => Promise<T> | T): Promise<T> {
  const locks = getLockManager();
  if (!locks) throw new Error("Web Locks API unavailable");
  return (await locks.request(name, { mode: "exclusive" }, async () => fn())) as T;
}