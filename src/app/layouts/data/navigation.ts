import { Home, MessageSquare, FolderKanban, Hammer, Bot, Brain, ListTodo, Sparkles, Plug, Rocket, Bell } from "lucide-react";

export const nav = [
  { section: "ArVO", title: "Home", url: "/home" as const, icon: Home, disabled: false, badge: null as string | null },
  { section: "ArVO", title: "Projects", url: "/projects" as const, icon: FolderKanban, disabled: false, badge: null },
  { section: "ArVO", title: "Workspace", url: "/workspace" as const, icon: MessageSquare, disabled: false, badge: null },
  { section: "OS", title: "Forge", url: "/forge" as const, icon: Hammer, disabled: false, badge: "New" },
  { section: "OS", title: "Agents", url: "/agents" as const, icon: Bot, disabled: false, badge: null },
  { section: "OS", title: "Knowledge", url: "/knowledge" as const, icon: Brain, disabled: false, badge: null },
  { section: "OS", title: "Memory", url: "/memory" as const, icon: Brain, disabled: false, badge: null },
  { section: "OS", title: "Tasks", url: "/tasks" as const, icon: ListTodo, disabled: false, badge: null },
  { section: "OS", title: "Skills", url: "/skills" as const, icon: Sparkles, disabled: false, badge: null },
  { section: "OS", title: "Connections", url: "/connections" as const, icon: Plug, disabled: false, badge: null },
  { section: "OS", title: "Deployments", url: "/deployments" as const, icon: Rocket, disabled: false, badge: null },
  { section: "Utility", title: "Notifications", url: "/notifications" as const, icon: Bell, disabled: false, badge: null },
];
