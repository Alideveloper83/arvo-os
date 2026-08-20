export const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: "⌘K", label: "Open command palette" },
  { keys: "⌘N", label: "New chat" },
  { keys: "⌘⇧P", label: "New project" },
  { keys: "G H", label: "Go to Home" },
  { keys: "G W", label: "Go to Workspace" },
  { keys: "G P", label: "Go to Projects" },
  { keys: "G B", label: "Go to Builder" },
  { keys: "⌘,", label: "Open Settings" },
  { keys: "Esc", label: "Close dialogs" },
];

export const CONN_DEFAULTS = { github: false, vercel: false, supabase: false, figma: false };

export const NOTIFICATION_DEFAULTS = { system: true, project: true, tasks: true, deploys: true, ai: true, digest: false };
