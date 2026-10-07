import type { ReactNode } from "react";
import { toast } from "sonner";
import {
  Home, MessageSquare, FolderKanban, Settings as SettingsIcon, Upload, FileSignature,
  Sparkles, Bell, LogOut, Sun, Moon, FolderPlus, Hammer, Rocket, Inbox,
} from "lucide-react";
import type { NavigateFn } from "./types.helper";
import { getProjectDirectory, getRecentConversations, projectSnapshotFor } from "@/app/read-models";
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
  goto: (path: string, r?: Recent) => void;
}): PaletteItem[] {
  const { theme, toggle, navigate, close, goto } = opts;
  const built: PaletteItem[] = [];

  built.push(
    { id: "qa-new-chat", label: "New chat", hint: "Start a fresh conversation", section: "Quick Actions", kind: "Action",
      icon: MessageSquare, shortcut: "⌘N",
      onRun: () => { close(); toast.success("New chat started"); navigate({ to: "/workspace" }); },
      preview: { title: "New chat", description: "Open a fresh AI Workspace conversation." } },
    { id: "qa-new-project", label: "New project", hint: "Create a project", section: "Quick Actions", kind: "Action",
      icon: FolderPlus, shortcut: "⌘⇧P",
      onRun: () => { close(); toast.success("Project created"); navigate({ to: "/projects" }); },
      preview: { title: "New project", description: "Spin up a new project workspace." } },
    { id: "qa-open-builder", label: "Open Forge", section: "Quick Actions", kind: "Action",
      icon: Hammer, shortcut: "G B",
      onRun: () => { close(); navigate({ to: "/forge" }); },
      preview: { title: "Forge", description: "Your AI product operating room." } },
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
      onRun: () => { close(); toast.success("Deployment queued"); navigate({ to: "/forge" }); },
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

  const nav = [
    { path: "/home", label: "Home", icon: Home, shortcut: "G H", desc: "Command center." },
    { path: "/workspace", label: "AI Workspace", icon: MessageSquare, shortcut: "G W", desc: "Chat with agents." },
    { path: "/projects", label: "Projects", icon: FolderKanban, shortcut: "G P", desc: "All active work." },
    { path: "/inbox", label: "Inbox", icon: Inbox, shortcut: "G I", desc: "Everything happening across ArVO." },
    { path: "/forge", label: "Forge", icon: Hammer, shortcut: "G B", desc: "Mission control." },
    { path: "/notifications", label: "Notifications", icon: Bell, desc: "Notification previews." },
    { path: "/settings", label: "Settings", icon: SettingsIcon, shortcut: "⌘,", desc: "Preferences." },
  ];
  nav.forEach((n) => built.push({
    id: `nav-${n.path}`, label: n.label, section: "Navigation", kind: "Page", icon: n.icon, shortcut: n.shortcut,
    onRun: () => goto(n.path, { id: `nav-${n.path}`, label: n.label, path: n.path, kind: "Page" }),
    preview: { title: n.label, description: n.desc },
  }));

  getProjectDirectory(8).forEach((p) => {
    const snap = projectSnapshotFor(p);
    built.push({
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
            <PreviewStat label="Progress" value={snap.progress == null ? "no tasks" : `${snap.progress}%`} />
            <PreviewStat label="Health" value={p.health} />
          </div>
        ),
      },
    });
  });

  getRecentConversations(8).forEach((c) => built.push({
    id: `chat-${c.id}`, label: c.title, hint: c.preview, section: "Recent Chats", kind: "Chat",
    icon: MessageSquare, meta: c.updatedAt,
    onRun: () => goto("/workspace", { id: `chat-${c.id}`, label: c.title, path: "/workspace", kind: "Chat" }),
    preview: { title: c.title, description: c.preview ?? "Continue this conversation.", body: (
      <div className="text-[11px] text-muted-foreground font-mono">Model: {c.model ?? "auto"} · Updated {c.updatedAt}</div>
    ) },
  }));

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
}
