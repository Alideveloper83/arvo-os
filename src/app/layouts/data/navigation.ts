import { Home, MessageSquare, FolderKanban, Hammer, Sparkles, Plug } from "lucide-react";

// Universal destinations only. Project-scoped surfaces (Tasks, Knowledge,
// Memory, Agents, Deployments, …) live in the ProjectShell tab navigation;
// Notifications lives in the top bar bell. Their routes remain functional.
export const nav = [
  { section: "ArVO", title: "Home", url: "/home" as const, icon: Home, disabled: false, badge: null as string | null },
  { section: "ArVO", title: "Projects", url: "/projects" as const, icon: FolderKanban, disabled: false, badge: null },
  { section: "ArVO", title: "Workspace", url: "/workspace" as const, icon: MessageSquare, disabled: false, badge: null },
  { section: "OS", title: "Forge", url: "/forge" as const, icon: Hammer, disabled: false, badge: "New" },
  { section: "OS", title: "Skills", url: "/skills" as const, icon: Sparkles, disabled: false, badge: null },
  { section: "OS", title: "Connections", url: "/connections" as const, icon: Plug, disabled: false, badge: null },
];
