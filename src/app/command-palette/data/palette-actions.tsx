import { toast } from "sonner";
import {
  Home, MessageSquare, FolderKanban, Settings as SettingsIcon,
  Sparkles, Bell, LogOut, Sun, Moon, FolderPlus, Hammer, Inbox,
} from "lucide-react";
import type { NavigateFn } from "./types.helper";
import {
  conversationWorkHash, conversationWorkPath, formatConversationTime, projectSnapshotFor,
} from "@/app/read-models";
import type { Conversation } from "@/domains/workspace";
import type { Project } from "@/domains/projects";
import { auth } from "@/infrastructure/auth";
import type { PaletteItem, Recent } from "../types";

function PreviewStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/60 bg-background px-2 py-1.5">
      <p className="text-[9.5px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[11px] font-medium capitalize truncate">{value}</p>
    </div>
  );
}

export function buildPaletteItems(opts: {
  theme: string;
  toggle: () => void;
  navigate: NavigateFn;
  close: () => void;
  goto: (path: string, r?: Recent, hash?: string) => void;
  chats: Conversation[];
  createChat: () => boolean;
  projects: Project[];
  createProject: () => Project | null;
}): PaletteItem[] {
  const { theme, toggle, navigate, close, goto, chats, createChat, projects, createProject } = opts;
  const built: PaletteItem[] = [];

  built.push(
    { id: "qa-new-chat", label: "New chat", hint: "Start a fresh conversation", section: "Quick Actions", kind: "Action",
      icon: MessageSquare,
      onRun: () => {
        close();
        if (createChat()) { toast.success("New chat created"); navigate({ to: "/workspace" }); }
        else toast.error("Couldn't save — browser storage is full or blocked.");
      },
      preview: { title: "New chat", description: "Create a persisted conversation in the AI Workspace." } },
    { id: "qa-new-project", label: "New project", hint: "Create a project", section: "Quick Actions", kind: "Action",
      icon: FolderPlus,
      onRun: () => {
        close();
        const created = createProject();
        if (created) { toast.success(`Created ${created.name}`); navigate({ to: "/projects" }); }
        else toast.error("Couldn't save — browser storage is full or blocked.");
      },
      preview: { title: "New project", description: "Create an untitled project and open the Projects board." } },
    { id: "qa-open-builder", label: "Open Forge", section: "Quick Actions", kind: "Action",
      icon: Hammer,
      onRun: () => { close(); navigate({ to: "/forge" }); },
      preview: { title: "Forge", description: "Sample build and artifact preview; no build execution." } },
    { id: "qa-open-workspace", label: "Open Workspace", section: "Quick Actions", kind: "Action",
      icon: MessageSquare,
      onRun: () => { close(); navigate({ to: "/workspace" }); },
      preview: { title: "AI Workspace", description: "Saved conversations with canned local replies; no model connected." } },
    { id: "qa-toggle-theme", label: "Toggle theme", section: "Quick Actions", kind: "Action",
      icon: theme === "dark" ? Sun : Moon, meta: theme,
      onRun: () => { toggle(); toast(`Theme: ${theme === "dark" ? "light" : "dark"}`); },
      preview: { title: "Toggle theme", description: `Currently ${theme}. Switch to ${theme === "dark" ? "light" : "dark"}.` } },
  );

  const nav = [
    { path: "/home", label: "Home", icon: Home, desc: "Command center." },
    { path: "/workspace", label: "AI Workspace", icon: MessageSquare, desc: "Saved chats with canned local replies." },
    { path: "/projects", label: "Projects", icon: FolderKanban, desc: "Project directory." },
    { path: "/inbox", label: "Inbox", icon: Inbox, desc: "Activity derived from current local records." },
    { path: "/forge", label: "Forge", icon: Hammer, desc: "Sample build and artifact preview." },
    { path: "/notifications", label: "Notifications", icon: Bell, desc: "Local task completions and labelled samples." },
    { path: "/settings", label: "Settings", icon: SettingsIcon, desc: "Preferences." },
  ];
  nav.forEach((n) => built.push({
    id: `nav-${n.path}`, label: n.label, section: "Navigation", kind: "Page", icon: n.icon,
    onRun: () => goto(n.path, { id: `nav-${n.path}`, label: n.label, path: n.path, kind: "Page" }),
    preview: { title: n.label, description: n.desc },
  }));

  projects.forEach((p) => {
    const snap = projectSnapshotFor(p);
    built.push({
      id: `proj-${p.id}`, label: p.name, hint: p.description, section: "Recent Projects", kind: "Project",
      icon: FolderKanban, meta: snap.stage,
      onRun: () => goto(`/projects/${p.id}`, { id: `proj-${p.id}`, label: p.name, path: `/projects/${p.id}`, kind: "Project" }),
      preview: {
        title: `${p.icon} ${p.name}`,
        description: p.description,
        body: (
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <PreviewStat label="Stage" value={snap.stage} />
            <PreviewStat label="Status" value={p.status} />
            <PreviewStat label="Progress" value={snap.progress == null ? "no tasks" : `${snap.progress}%`} />
            <PreviewStat label="Health" value={snap.health ?? "no signal"} />
          </div>
        ),
      },
    });
  });

  chats.forEach((c) => {
    const path = conversationWorkPath(c);
    built.push({
      id: `chat-${c.id}`, label: c.title, hint: c.preview, section: "Recent Chats", kind: "Chat",
      icon: MessageSquare, meta: formatConversationTime(c.updatedAt),
      onRun: () => goto(path, { id: `chat-${c.id}`, label: c.title, path, kind: "Chat" }, conversationWorkHash(c)),
      preview: { title: c.title, description: c.preview ?? "Continue this conversation.", body: (
        <div className="text-[11px] text-muted-foreground font-mono">Updated {formatConversationTime(c.updatedAt)} · replies are canned local text</div>
      ) },
    });
  });

  built.push(
    { id: "set-profile", label: "Edit profile", section: "Settings", kind: "Setting", icon: SettingsIcon,
      onRun: () => goto("/profile"),
      preview: { title: "Edit profile", description: "Update your name, avatar, and bio." } },
    { id: "set-appearance", label: "Appearance", section: "Settings", kind: "Setting", icon: Sparkles,
      onRun: () => goto("/settings"),
      preview: { title: "Appearance", description: "Theme and motion preferences." } },
    { id: "set-signout", label: "Sign out", section: "Settings", kind: "Setting", icon: LogOut,
      onRun: () => { auth.clear(); close(); toast.success("Signed out"); navigate({ to: "/login" }); },
      preview: { title: "Sign out", description: "End this session. Onboarding stays complete." } },
  );

  return built;
}
