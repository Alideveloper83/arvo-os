import { isBrowser, readJSON, writeJSONStrict } from "./storage";

/**
 * Revisioned document — the cross-tab integrity layer under the whole-document
 * stores (project registry, conversations, notifications).
 *
 * Those stores persist one JSON document per key, so a blind write from a tab
 * holding a stale in-memory copy silently destroys whatever another tab wrote
 * in the meantime. Two cheap safeguards fix that without a sync system:
 *
 * 1. Compare-and-swap: every document has a sibling `<key>:rev` counter. A write
 *    only lands when the stored revision still matches what this tab last saw;
 *    otherwise the caller adopts the newer document and re-applies its own
 *    mutation over it (`mutate()` in each store).
 * 2. `storage` events: writes from another tab are adopted here immediately, so
 *    open tabs converge instead of racing.
 *
 * Legacy documents have no `:rev` key — they read as revision 0 and gain one on
 * their first write, so nothing needs migrating.
 */
export type CommitStatus = "ok" | "conflict" | "error";

export interface CommitResult<T> {
  status: CommitStatus;
  /** Newest usable stored document when status is "conflict"; otherwise null. */
  latest: T | null;
}

export interface RevisionedDoc<T> {
  /** Read + parse the stored document, remembering its revision. */
  load(): T | null;
  /** Read the newest stored document without assuming it is ours. */
  current(): { value: T | null; stale: boolean };
  /** Write only when no other tab advanced the document since our base revision. */
  save(next: T): CommitResult<T>;
  /** Fire when another tab changed this document. */
  subscribeExternal(listener: () => void): () => void;
}

export function createRevisionedDoc<T>(key: string, parse: (raw: unknown) => T | null): RevisionedDoc<T> {
  const revKey = `${key}:rev`;
  const readRev = () => {
    const raw = readJSON<unknown>(revKey, 0);
    return typeof raw === "number" && Number.isFinite(raw) && raw >= 0 ? raw : 0;
  };

  let baseRev = 0;
  const external = new Set<() => void>();

  if (isBrowser()) {
    window.addEventListener("storage", (event) => {
      if (event.key !== key && event.key !== revKey) return;
      external.forEach((listener) => listener());
    });
  }

  return {
    load() {
      baseRev = readRev();
      return parse(readJSON<unknown>(key, null));
    },
    current() {
      const rev = readRev();
      return { value: parse(readJSON<unknown>(key, null)), stale: rev !== baseRev };
    },
    save(next) {
      const rev = readRev();
      if (rev !== baseRev) {
        baseRev = rev;
        return { status: "conflict", latest: parse(readJSON<unknown>(key, null)) };
      }
      if (!writeJSONStrict(key, next)) return { status: "error", latest: null };
      writeJSONStrict(revKey, rev + 1);
      baseRev = rev + 1;
      return { status: "ok", latest: null };
    },
    subscribeExternal(listener) {
      external.add(listener);
      return () => {
        external.delete(listener);
      };
    },
  };
}
