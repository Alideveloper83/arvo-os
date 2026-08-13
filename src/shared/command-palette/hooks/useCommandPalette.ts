import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTheme } from "@/shared/components/theme-provider";
import { RECENT_KEY, HISTORY_KEY, type PaletteItem, type Recent } from "../types";
import { loadJSON, pushRecent, pushHistory } from "../utils/storage";
import { score } from "../utils/fuzzy";
import { buildPaletteItems } from "../data/palette-actions";

export function useCommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [highlight, setHighlight] = useState(0);
  const [recents, setRecents] = useState<Recent[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setRecents(loadJSON<Recent[]>(RECENT_KEY, []));
      setHistory(loadJSON<string[]>(HISTORY_KEY, []));
      setQ(""); setHighlight(0);
    }
  }, [open]);

  const close = () => setOpen(false);
  const goto = (path: string, r?: Recent) => { if (r) pushRecent(r); close(); navigate({ to: path }); };

  const items: PaletteItem[] = useMemo(
    () => buildPaletteItems({ theme, toggle, navigate, close, goto }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme],
  );

  const filtered = useMemo(() => {
    if (!q) {
      const rank = new Map(history.map((id, i) => [id, history.length - i]));
      return [...items].sort((a, b) => (rank.get(b.id) ?? 0) - (rank.get(a.id) ?? 0));
    }
    return items
      .map((it) => ({ it, s: score(q, `${it.label} ${it.hint ?? ""} ${it.kind}`) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.it);
  }, [items, q, history]);

  const grouped = useMemo(() => {
    const byOrder: string[] = [];
    const map: Record<string, PaletteItem[]> = {};
    filtered.forEach((i) => {
      if (!map[i.section]) { map[i.section] = []; byOrder.push(i.section); }
      map[i.section].push(i);
    });
    return byOrder.map((s) => ({ section: s, items: map[s] }));
  }, [filtered]);

  const flat = grouped.flatMap((g) => g.items);
  const current = flat[Math.min(highlight, flat.length - 1)];

  useEffect(() => { setHighlight(0); }, [q]);

  useEffect(() => {
    if (!listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-idx="${highlight}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [highlight]);

  const run = (i: PaletteItem) => { pushHistory(i.id); i.onRun(); };

  const onKeyDown: React.KeyboardEventHandler = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlight((h) => Math.min(flat.length - 1, h + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHighlight((h) => Math.max(0, h - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); if (current) run(current); }
    else if ((e.metaKey || e.ctrlKey) && e.key === "Backspace") { e.preventDefault(); setQ(""); }
  };

  return { open, setOpen, q, setQ, highlight, setHighlight, listRef, grouped, flat, current, run, onKeyDown };
}
