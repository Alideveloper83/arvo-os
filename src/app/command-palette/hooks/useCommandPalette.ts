import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { readJSON, storageKeys } from "@/infrastructure/persistence";
import { useTheme } from "@/shared/components/theme-provider";
import { matchConversation, useRecentConversations } from "@/app/read-models";
import { newProjectDraft, saveProject } from "@/domains/projects";
import { useProjects } from "@/domains/projects";
import { type PaletteItem, type Recent } from "../types";
import { OPEN_COMMAND_PALETTE_EVENT } from "../events";
import { loadHistory, loadRecents, pushRecent, pushHistory } from "../utils/storage";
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
        // Read fresh each press so the Keyboard settings toggle applies live.
        if (!readJSON(storageKeys.settings.keyboardEnabled, true)) return;
        e.preventDefault(); setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setRecents(loadRecents());
      setHistory(loadHistory());
      setQ(""); setHighlight(0);
    }
  }, [open]);

  const close = () => setOpen(false);
  const goto = (path: string, r?: Recent, hash?: string) => { if (r) pushRecent(r); close(); navigate(hash ? { to: path, hash } : { to: path }); };
  const recentChats = useRecentConversations();
  const projects = useProjects();
  const chatsById = useMemo(
    () => new Map(recentChats.map((c) => [`chat-${c.id}`, c])),
    [recentChats],
  );
  const newProject = async () => {
    const draft = newProjectDraft();
    const result = await saveProject(draft);
    return result.ok ? draft : null;
  };

  const items: PaletteItem[] = useMemo(
    () => buildPaletteItems({ theme, toggle, navigate, close, goto, chats: recentChats, projects, createProject: newProject }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme, recentChats, projects],
  );

  const filtered = useMemo(() => {
    if (!q) {
      const rank = new Map(history.map((id, i) => [id, history.length - i]));
      return [...items].sort((a, b) => (rank.get(b.id) ?? 0) - (rank.get(a.id) ?? 0));
    }
    return items
      .flatMap((it): { it: PaletteItem; s: number }[] => {
        // Chat rows search titles *and* message bodies through the same matcher
        // the rail uses, so a chat is findable by what was said in it from every
        // surface. The snippet replaces the preview when only a body matched, and
        // a body-only hit still scores low enough to sit under a title hit.
        const chat = it.kind === "Chat" ? chatsById.get(it.id) : undefined;
        if (chat) {
          const hit = matchConversation(chat, q);
          if (!hit) return [];
          const hint = hit.snippet ?? it.hint;
          const s = Math.max(score(q, `${it.label} ${it.hint ?? ""} ${it.kind}`), 1);
          return [{ it: { ...it, hint }, s }];
        }
        const s = score(q, `${it.label} ${it.hint ?? ""} ${it.kind}`);
        return s > 0 ? [{ it, s }] : [];
      })
      .sort((a, b) => b.s - a.s)
      .map((x) => x.it);
  }, [items, q, history, chatsById]);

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
