export const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: "⌘K", label: "Open command palette" },
  { keys: "⌘B", label: "Toggle sidebar" },
  { keys: "⌘N", label: "New chat (Workspace)" },
  { keys: "⌘⌫", label: "Clear palette search" },
  { keys: "/", label: "Focus search (Knowledge, Memory, Agents)" },
  { keys: "← →", label: "Switch Forge stage (outside a text field)" },
  { keys: "Esc", label: "Close dialogs and menus" },
];

export const CONN_DEFAULTS = { github: false, vercel: false, supabase: false, figma: false };
