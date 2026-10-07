import { Bot, Home, Inbox, MessageSquare, FolderKanban, Sparkles, Plug } from "lucide-react";

// Universal destinations only. Project-scoped surfaces (Tasks, Knowledge,
// Memory, Deployments, Forge, …) live in the ProjectShell tab navigation;
// Notifications previews live in the top bar bell. Their routes remain
// functional. Inbox is universal: the operational feed spans every scope,
// project-filtered views stay under the project tabs. Agents is universal
// too: the Agent Center spans every scope, project rosters stay under the
// project tabs.
export const nav = [
  { section: "ArVO", title: "Home", url: "/home" as const, icon: Home, disabled: false, badge: null as string | null },
  { section: "ArVO", title: "Projects", url: "/projects" as const, icon: FolderKanban, disabled: false, badge: null },
  { section: "ArVO", title: "Workspace", url: "/workspace" as const, icon: MessageSquare, disabled: false, badge: null },
  { section: "OS", title: "Inbox", url: "/inbox" as const, icon: Inbox, disabled: false, badge: null },
  { section: "OS", title: "Skills", url: "/skills" as const, icon: Sparkles, disabled: false, badge: null },
  { section: "OS", title: "Agents", url: "/agents" as const, icon: Bot, disabled: false, badge: null },
  { section: "OS", title: "Connections", url: "/connections" as const, icon: Plug, disabled: false, badge: null },
];
