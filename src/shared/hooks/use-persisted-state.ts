import { useEffect, useState } from "react";

/**
 * localStorage-backed React state. Reads once on client mount (SSR-safe).
 * Namespace all keys with `arvo:` to avoid collisions.
 */
export function usePersistedState<T>(key: string, initial: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(initial);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw != null) setValue(JSON.parse(raw) as T);
    } catch {}
    setHydrated(true);
  }, [key]);

  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }, [key, value, hydrated]);

  return [value, setValue];
}
