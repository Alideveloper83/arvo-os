import type { ReactNode } from "react";

export const MAX_RECENTS = 6;

export type Recent = { id: string; label: string; path: string; kind: string };

export type PaletteItem = {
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
