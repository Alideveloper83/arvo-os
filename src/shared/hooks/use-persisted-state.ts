import { useEffect, useState } from "react";
import { toast } from "sonner";
import { readJSON, writeJSONStrict } from "@/infrastructure/persistence";

/** Matches the storage-failure copy used across the write-first stores. */
const FAIL = "Couldn't save — browser storage is full or blocked.";

/**
 * localStorage-backed React state. Reads once on client mount (SSR-safe).
 * Namespace all keys with `arvo:` to avoid collisions.
 *
 * Writes go through `writeJSONStrict`: a quota/blocked-storage failure never
 * passes as success — the user gets an explicit error toast instead.
 */
export function usePersistedState<T>(
  key: string,
  initial: T,
): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(initial);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setValue(readJSON<T>(key, initial));
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!hydrated) return;
    if (!writeJSONStrict(key, value)) toast.error(FAIL);
  }, [key, value, hydrated]);

  return [value, setValue];
}
