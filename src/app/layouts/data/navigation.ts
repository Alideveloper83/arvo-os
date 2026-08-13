import { Home, MessageSquare, FolderKanban, Hammer } from "lucide-react";

export const nav = [
  { title: "Home", url: "/home" as const, icon: Home, disabled: false, badge: null as string | null },
  { title: "AI Workspace", url: "/workspace" as const, icon: MessageSquare, disabled: false, badge: null },
  { title: "Projects", url: "/projects" as const, icon: FolderKanban, disabled: false, badge: null },
  { title: "Builder", url: "/builder" as const, icon: Hammer, disabled: false, badge: "New" },
];
