import { useEffect, useState } from "react";
import { readJSON, writeJSON } from "@/infrastructure/persistence";

/**
 * localStorage-backed React state. Reads once on client mount (SSR-safe).
 * Namespace all keys with `arvo:` to avoid collisions.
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
    writeJSON(key, value);
  }, [key, value, hydrated]);

  return [value, setValue];
}
