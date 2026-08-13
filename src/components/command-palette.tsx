import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { ScrollArea } from "@/shared/ui/scroll-area";
import {
  Home, MessageSquare, FolderKanban, Settings as SettingsIcon, Plus, Upload, FileSignature,
  Search, Sparkles, Bell, LogOut, Sun, Moon, Clock, FileText, FolderPlus, Hammer, Rocket,
  ArrowUpRight, CornerDownLeft, ArrowUp, ArrowDown, Command as CmdIcon,
} from "lucide-react";
import { toast } from "sonner";
import { initialProjects } from "@/domains/projects";
import { initialConversations } from "@/domains/workspace";
import { auth } from "@/infrastructure/auth";
import { useTheme } from "@/shared/components/theme-provider";
import { cn } from "@/shared/utils/cn";

const RECENT_KEY = "arvo:cmd-recents";
const HISTORY_KEY = "arvo:cmd-history";
const MAX_RECENTS = 6;

type Recent = { id: string; label: string; path: string; kind: string };

type Item = {
  id: string;
  label: string;
  hint?: string;
  section: string;
  kind: string;
  icon: React.ComponentType<{ className?: string }>;
  meta?: string;
  shortcut?: string;
  onRun: () => void;
  preview?: { title: string; description: string; body?: ReactNode };
};

function loadJSON<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
function pushRecent(r: Recent) {
  const list = loadJSON<Recent[]>(RECENT_KEY, []).filter((x) => x.id !== r.id);
  localStorage.setItem(RECENT_KEY, JSON.stringify([r, ...list].slice(0, MAX_RECENTS)));
}
function pushHistory(id: string) {
  const list = loadJSON<string[]>(HISTORY_KEY, []).filter((x) => x !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify([id, ...list].slice(0, 20)));
}

/** Small fuzzy scorer. Returns 0 if no match, higher is better. */
function score(query: string, text: string): number {
  if (!query) return 1;
  const q = query.toLowerCase(); const t = text.toLowerCase();
  if (t === q) return 1000;
  if (t.startsWith(q)) return 500 - t.length;
  const idx = t.indexOf(q);
  if (idx !== -1) return 200 - idx;
  // subsequence
  let ti = 0, hits = 0;
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi];
    const found = t.indexOf(c, ti);
    if (found === -1) return 0;
    hits += 10 - Math.min(9, found - ti);
    ti = found + 1;
  }
  return hits;
}

export function CommandPalette() {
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

  const items: Item[] = useMemo(() => {
    const built: Item[] = [];
    // Quick actions
    built.push(
      { id: "qa-new-chat", label: "New chat", hint: "Start a fresh conversation", section: "Quick Actions", kind: "Action",
        icon: MessageSquare, shortcut: "⌘N",
        onRun: () => { close(); toast.success("New chat started"); navigate({ to: "/workspace" }); },
        preview: { title: "New chat", description: "Open a fresh AI Workspace conversation." } },
      { id: "qa-new-project", label: "New project", hint: "Create a project", section: "Quick Actions", kind: "Action",
        icon: FolderPlus, shortcut: "⌘⇧P",
        onRun: () => { close(); toast.success("Project created"); navigate({ to: "/projects" }); },
        preview: { title: "New project", description: "Spin up a new project workspace." } },
      { id: "qa-open-builder", label: "Open Builder", section: "Quick Actions", kind: "Action",
        icon: Hammer, shortcut: "G B",
        onRun: () => { close(); navigate({ to: "/builder" }); },
        preview: { title: "Builder Workspace", description: "Your AI product operating room." } },
      { id: "qa-open-workspace", label: "Open Workspace", section: "Quick Actions", kind: "Action",
        icon: MessageSquare, shortcut: "G W",
        onRun: () => { close(); navigate({ to: "/workspace" }); },
        preview: { title: "AI Workspace", description: "Chat with your team of agents." } },
      { id: "qa-toggle-theme", label: "Toggle theme", section: "Quick Actions", kind: "Action",
        icon: theme === "dark" ? Sun : Moon, meta: theme,
        onRun: () => { toggle(); toast(`Theme: ${theme === "dark" ? "light" : "dark"}`); },
        preview: { title: "Toggle theme", description: `Currently ${theme}. Switch to ${theme === "dark" ? "light" : "dark"}.` } },
      { id: "qa-deploy", label: "Deploy build", section: "Quick Actions", kind: "Action",
        icon: Rocket,
        onRun: () => { close(); toast.success("Deployment queued"); navigate({ to: "/builder" }); },
        preview: { title: "Deploy build", description: "Ship your current build to production." } },
      { id: "qa-export-prd", label: "Export PRD", section: "Quick Actions", kind: "Action",
        icon: FileSignature,
        onRun: () => { close(); toast.success("PRD exported"); },
        preview: { title: "Export PRD", description: "Download the current product spec as Markdown." } },
      { id: "qa-upload", label: "Upload document", section: "Quick Actions", kind: "Action",
        icon: Upload,
        onRun: () => { close(); toast("Upload dialog opening…"); },
        preview: { title: "Upload document", description: "Attach a file to feed to your agents." } },
    );
    // Navigation
    const nav = [
      { path: "/home", label: "Home", icon: Home, shortcut: "G H", desc: "Command center." },
      { path: "/workspace", label: "AI Workspace", icon: MessageSquare, shortcut: "G W", desc: "Chat with agents." },
      { path: "/projects", label: "Projects", icon: FolderKanban, shortcut: "G P", desc: "All active work." },
      { path: "/builder", label: "Builder", icon: Hammer, shortcut: "G B", desc: "Mission control." },
      { path: "/notifications", label: "Notifications", icon: Bell, desc: "Activity center." },
      { path: "/settings", label: "Settings", icon: SettingsIcon, shortcut: "⌘,", desc: "Preferences." },
    ];
    nav.forEach((n) => built.push({
      id: `nav-${n.path}`, label: n.label, section: "Navigation", kind: "Page", icon: n.icon, shortcut: n.shortcut,
      onRun: () => goto(n.path, { id: `nav-${n.path}`, label: n.label, path: n.path, kind: "Page" }),
      preview: { title: n.label, description: n.desc },
    }));
    // Projects
    initialProjects.slice(0, 8).forEach((p) => built.push({
      id: `proj-${p.id}`, label: p.name, hint: p.description, section: "Recent Projects", kind: "Project",
      icon: FolderKanban, meta: p.stage,
      onRun: () => goto(`/projects/${p.id}`, { id: `proj-${p.id}`, label: p.name, path: `/projects/${p.id}`, kind: "Project" }),
      preview: {
        title: `${p.icon} ${p.name}`,
        description: p.description,
        body: (
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <PreviewStat label="Stage" value={p.stage} />
            <PreviewStat label="Status" value={p.status} />
            <PreviewStat label="Progress" value={`${p.progress}%`} />
            <PreviewStat label="Health" value={p.health} />
          </div>
        ),
      },
    }));
    // Chats
    initialConversations.slice(0, 8).forEach((c) => built.push({
      id: `chat-${c.id}`, label: c.title, hint: c.preview, section: "Recent Chats", kind: "Chat",
      icon: MessageSquare, meta: c.updatedAt,
      onRun: () => goto("/workspace", { id: `chat-${c.id}`, label: c.title, path: "/workspace", kind: "Chat" }),
      preview: { title: c.title, description: c.preview ?? "Continue this conversation.", body: (
        <div className="text-[11px] text-muted-foreground font-mono">Model: {c.model ?? "auto"} · Updated {c.updatedAt}</div>
      ) },
    }));
    // Settings
    built.push(
      { id: "set-profile", label: "Edit profile", section: "Settings", kind: "Setting", icon: SettingsIcon,
        onRun: () => goto("/profile"),
        preview: { title: "Edit profile", description: "Update your name, avatar, and bio." } },
      { id: "set-appearance", label: "Appearance", section: "Settings", kind: "Setting", icon: Sparkles,
        onRun: () => goto("/settings"),
        preview: { title: "Appearance", description: "Theme, density, and motion preferences." } },
      { id: "set-signout", label: "Sign out", section: "Settings", kind: "Setting", icon: LogOut,
        onRun: () => { auth.clear(); close(); toast.success("Signed out"); navigate({ to: "/login" }); },
        preview: { title: "Sign out", description: "End this session. Onboarding stays complete." } },
    );
    return built;
  }, [theme]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    if (!q) {
      // No query: show all, but boost by recent history
      const rank = new Map(history.map((id, i) => [id, history.length - i]));
      return [...items].sort((a, b) => (rank.get(b.id) ?? 0) - (rank.get(a.id) ?? 0));
    }
    return items
      .map((it) => ({ it, s: score(q, `${it.label} ${it.hint ?? ""} ${it.kind}`) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.it);
  }, [items, q, history]);

  // Group filtered into sections while preserving sort order via first-seen
  const grouped = useMemo(() => {
    const byOrder: string[] = [];
    const map: Record<string, Item[]> = {};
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

  const run = (i: Item) => { pushHistory(i.id); i.onRun(); };

  const onKeyDown: React.KeyboardEventHandler = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlight((h) => Math.min(flat.length - 1, h + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHighlight((h) => Math.max(0, h - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); if (current) run(current); }
    else if ((e.metaKey || e.ctrlKey) && e.key === "Backspace") { e.preventDefault(); setQ(""); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="p-0 gap-0 overflow-hidden max-w-[860px] w-[calc(100vw-2rem)] rounded-xl border-border/80 shadow-2xl"
        onKeyDown={onKeyDown}
      >
        {/* Search bar */}
        <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search anything…"
            className="border-0 shadow-none focus-visible:ring-0 h-8 px-0 text-sm bg-transparent"
          />
          <kbd className="hidden sm:inline-flex text-[10px] font-mono text-muted-foreground border border-border rounded px-1.5 py-0.5">esc</kbd>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_260px] max-h-[70vh] sm:max-h-[520px]">
          {/* Left pane: sections */}
          <div ref={listRef} className="min-h-[300px] overflow-y-auto py-1.5">
            {flat.length === 0 ? (
              <EmptyState q={q} />
            ) : (
              grouped.map((g) => {
                let cursor = flat.indexOf(g.items[0]);
                return (
                  <div key={g.section} className="py-1">
                    <div className="px-3 py-1 text-[10px] uppercase tracking-widest text-muted-foreground font-medium">
                      {g.section}
                    </div>
                    <div className="px-1.5">
                      {g.items.map((it) => {
                        const idx = cursor++;
                        const active = idx === highlight;
                        return (
                          <button
                            key={it.id}
                            data-idx={idx}
                            onMouseEnter={() => setHighlight(idx)}
                            onClick={() => run(it)}
                            className={cn(
                              "group w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors",
                              active ? "bg-accent text-foreground" : "text-foreground/85 hover:bg-accent/60",
                            )}
                          >
                            <it.icon className={cn("h-3.5 w-3.5 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
                            <span className="flex-1 min-w-0 truncate text-[12.5px]">{it.label}</span>
                            {it.meta && <span className="text-[10px] text-muted-foreground font-mono">{it.meta}</span>}
                            {it.shortcut && (
                              <kbd className="text-[10px] font-mono text-muted-foreground border border-border rounded px-1.5 py-0.5">
                                {it.shortcut}
                              </kbd>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right pane: preview */}
          <aside className="hidden sm:flex flex-col border-l border-border bg-muted/20">
            {current ? (
              <div className="flex-1 p-4 overflow-y-auto">
                <div className="flex items-center gap-2 mb-2">
                  <div className="grid h-8 w-8 place-items-center rounded-md bg-primary/10 text-primary">
                    <current.icon className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">{current.kind}</span>
                </div>
                <h3 className="text-sm font-semibold leading-tight">{current.preview?.title ?? current.label}</h3>
                <p className="mt-1 text-[11.5px] text-muted-foreground leading-relaxed">
                  {current.preview?.description ?? current.hint ?? "Press Enter to run."}
                </p>
                {current.preview?.body && <div className="mt-3">{current.preview.body}</div>}
                {current.shortcut && (
                  <div className="mt-4 flex items-center gap-2 text-[10.5px] text-muted-foreground">
                    <span>Shortcut</span>
                    <kbd className="font-mono border border-border rounded px-1.5 py-0.5 bg-background">{current.shortcut}</kbd>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 grid place-items-center p-6 text-center">
                <div>
                  <div className="mx-auto h-10 w-10 grid place-items-center rounded-full bg-muted mb-2">
                    <CmdIcon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-[11px] text-muted-foreground">Nothing to preview</p>
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Footer */}
        <div className="border-t border-border px-3 py-2 flex items-center justify-between text-[10px] text-muted-foreground bg-muted/30">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><ArrowUp className="h-2.5 w-2.5" /><ArrowDown className="h-2.5 w-2.5" /> navigate</span>
            <span className="inline-flex items-center gap-1"><CornerDownLeft className="h-2.5 w-2.5" /> select</span>
            <span className="hidden sm:inline">esc close</span>
          </div>
          <span className="font-mono inline-flex items-center gap-1"><CmdIcon className="h-2.5 w-2.5" />K</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EmptyState({ q }: { q: string }) {
  return (
    <div className="px-6 py-12 text-center">
      <div className="mx-auto h-12 w-12 grid place-items-center rounded-full bg-muted mb-3">
        <Search className="h-5 w-5 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium">No results for "{q}"</p>
      <p className="mt-1 text-[11px] text-muted-foreground">Try a project name, a page, or a command like "deploy"</p>
    </div>
  );
}

function PreviewStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/60 bg-background px-2 py-1.5">
      <p className="text-[9.5px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[11px] font-medium capitalize truncate">{value}</p>
    </div>
  );
}
