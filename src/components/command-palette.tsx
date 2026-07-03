import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator,
} from "@/components/ui/command";
import {
  Home, MessageSquare, FolderKanban, Settings as SettingsIcon, Plus, Upload, FileSignature,
  Search, Sparkles, Bell, LogOut, Sun, Moon, Clock, FileText, FolderPlus,
} from "lucide-react";
import { toast } from "sonner";
import { initialProjects, initialConversations } from "@/lib/mock-data";
import { auth } from "@/lib/mock-auth";
import { useTheme } from "@/components/theme-provider";

const RECENT_KEY = "arvo:cmd-recents";

type Recent = { id: string; label: string; path: string; kind: string };

function loadRecents(): Recent[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch { return []; }
}
function pushRecent(r: Recent) {
  const existing = loadRecents().filter((x) => x.id !== r.id);
  const next = [r, ...existing].slice(0, 5);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [recents, setRecents] = useState<Recent[]>([]);
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => { if (open) setRecents(loadRecents()); }, [open]);

  const close = () => { setOpen(false); setQ(""); };

  const go = (path: string, recent?: Recent) => {
    if (recent) pushRecent(recent);
    close();
    navigate({ to: path });
  };

  const projects = useMemo(() => initialProjects, []);
  const chats = useMemo(() => initialConversations, []);

  return (
    <CommandDialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setQ(""); }}>
      <CommandInput placeholder="Search projects, chats, commands…" value={q} onValueChange={setQ} />
      <CommandList className="max-h-[480px]">
        <CommandEmpty>
          <div className="py-6 text-center">
            <Search className="mx-auto h-5 w-5 text-muted-foreground mb-2" />
            <p className="text-xs">No results for "{q}"</p>
          </div>
        </CommandEmpty>

        {!q && recents.length > 0 && (
          <>
            <CommandGroup heading="Recent">
              {recents.map((r) => (
                <CommandItem key={r.id} value={`recent ${r.label}`} onSelect={() => go(r.path, r)}>
                  <Clock className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                  <span className="flex-1 truncate">{r.label}</span>
                  <span className="ml-2 text-[10px] text-muted-foreground">{r.kind}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Quick actions">
          <CommandItem onSelect={() => { close(); toast.success("New chat started"); navigate({ to: "/workspace" }); }}>
            <MessageSquare className="mr-2 h-3.5 w-3.5" /> New chat
            <kbd className="ml-auto text-[10px] text-muted-foreground font-mono">⌘N</kbd>
          </CommandItem>
          <CommandItem onSelect={() => { close(); toast.success("Project created"); navigate({ to: "/projects" }); }}>
            <FolderPlus className="mr-2 h-3.5 w-3.5" /> New project
            <kbd className="ml-auto text-[10px] text-muted-foreground font-mono">⌘⇧P</kbd>
          </CommandItem>
          <CommandItem onSelect={() => { close(); toast("Upload dialog opening…"); }}>
            <Upload className="mr-2 h-3.5 w-3.5" /> Upload document
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="AI actions">
          <CommandItem onSelect={() => { close(); toast("Drafting PRD…"); navigate({ to: "/workspace" }); }}>
            <FileSignature className="mr-2 h-3.5 w-3.5" /> Generate PRD
          </CommandItem>
          <CommandItem onSelect={() => { close(); toast("Running research agent…"); navigate({ to: "/workspace" }); }}>
            <Sparkles className="mr-2 h-3.5 w-3.5" /> Research a topic
          </CommandItem>
          <CommandItem onSelect={() => { close(); toast("Summarizing conversation…"); }}>
            <FileText className="mr-2 h-3.5 w-3.5" /> Summarize conversation
          </CommandItem>
          <CommandItem onSelect={() => { close(); toast("Running agent…"); }}>
            <Sparkles className="mr-2 h-3.5 w-3.5" /> Run AI agent
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Projects">
          {projects.map((p) => (
            <CommandItem
              key={p.id}
              value={`project ${p.name} ${p.description}`}
              onSelect={() => go(`/projects/${p.id}`, { id: `p-${p.id}`, label: p.name, path: `/projects/${p.id}`, kind: "Project" })}
            >
              <span className="mr-2 text-sm">{p.icon}</span>
              <span className="flex-1 truncate">{p.name}</span>
              <span className="ml-2 text-[10px] text-muted-foreground capitalize">{p.stage}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup heading="Recent chats">
          {chats.slice(0, 6).map((c) => (
            <CommandItem
              key={c.id}
              value={`chat ${c.title} ${c.preview ?? ""}`}
              onSelect={() => go("/workspace", { id: `c-${c.id}`, label: c.title, path: "/workspace", kind: "Chat" })}
            >
              <MessageSquare className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
              <span className="flex-1 truncate">{c.title}</span>
              <span className="ml-2 text-[10px] text-muted-foreground font-mono">{c.updatedAt}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup heading="Recent files">
          {["research-notes.pdf", "arvo-prd-v01.md", "budget-schema.sql"].map((f) => (
            <CommandItem key={f} onSelect={() => { close(); toast(`Opening ${f}`); }}>
              <FileText className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
              <span className="flex-1 truncate">{f}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Navigate">
          <CommandItem onSelect={() => go("/home")}><Home className="mr-2 h-3.5 w-3.5" /> Home
            <kbd className="ml-auto text-[10px] text-muted-foreground font-mono">G H</kbd>
          </CommandItem>
          <CommandItem onSelect={() => go("/workspace")}><MessageSquare className="mr-2 h-3.5 w-3.5" /> AI Workspace
            <kbd className="ml-auto text-[10px] text-muted-foreground font-mono">G W</kbd>
          </CommandItem>
          <CommandItem onSelect={() => go("/projects")}><FolderKanban className="mr-2 h-3.5 w-3.5" /> Projects
            <kbd className="ml-auto text-[10px] text-muted-foreground font-mono">G P</kbd>
          </CommandItem>
          <CommandItem onSelect={() => go("/settings")}><SettingsIcon className="mr-2 h-3.5 w-3.5" /> Settings
            <kbd className="ml-auto text-[10px] text-muted-foreground font-mono">⌘,</kbd>
          </CommandItem>
          <CommandItem onSelect={() => { close(); toast("Notifications opened"); }}>
            <Bell className="mr-2 h-3.5 w-3.5" /> Open notifications
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Preferences">
          <CommandItem onSelect={() => { toggle(); toast(`Theme: ${theme === "dark" ? "light" : "dark"}`); }}>
            {theme === "dark" ? <Sun className="mr-2 h-3.5 w-3.5" /> : <Moon className="mr-2 h-3.5 w-3.5" />}
            Toggle theme
          </CommandItem>
          <CommandItem
            onSelect={() => { auth.clear(); close(); toast.success("Signed out"); navigate({ to: "/login" }); }}
          >
            <LogOut className="mr-2 h-3.5 w-3.5" /> Sign out
          </CommandItem>
        </CommandGroup>
      </CommandList>
      <div className="border-t border-border px-3 py-2 flex items-center justify-between text-[10px] text-muted-foreground">
        <div className="flex items-center gap-3">
          <span><kbd className="font-mono">↑↓</kbd> navigate</span>
          <span><kbd className="font-mono">↵</kbd> select</span>
          <span><kbd className="font-mono">esc</kbd> close</span>
        </div>
        <span className="font-mono">⌘K</span>
      </div>
    </CommandDialog>
  );
}
