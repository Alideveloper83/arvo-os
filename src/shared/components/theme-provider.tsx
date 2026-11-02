import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { readString, storageKeys, writeString } from "@/infrastructure/persistence";

export type ThemeMode = "dark" | "light" | "system";
type Theme = "dark" | "light";

interface ThemeContextValue {
  /** Applied theme on <html> — "system" resolves through the OS preference. */
  theme: Theme;
  /** The user's stored selection; the single source of truth at `xos-theme`. */
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** Explicit switch to the opposite of what is currently applied. */
  toggle: () => void;
}

const ThemeCtx = createContext<ThemeContextValue>({ theme: "dark", mode: "dark", setMode: () => {}, toggle: () => {} });

const isThemeMode = (v: string): v is ThemeMode => v === "dark" || v === "light" || v === "system";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("dark");
  const [systemDark, setSystemDark] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const theme: Theme = mode === "system" ? (systemDark ? "dark" : "light") : mode;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    const stored = readString(storageKeys.theme, "dark");
    if (isThemeMode(stored)) setModeState(stored);
    setLoaded(true);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    if (loaded) writeString(storageKeys.theme, mode);
  }, [theme, mode, loaded]);

  const toggle = useCallback(() => setModeState(theme === "dark" ? "light" : "dark"), [theme]);

  return (
    <ThemeCtx.Provider value={{ theme, mode, setMode: setModeState, toggle }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export const useTheme = () => useContext(ThemeCtx);
