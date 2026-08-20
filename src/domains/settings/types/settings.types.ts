import type { LucideIcon } from "lucide-react";

export interface SettingsSection {
  id: SectionId;
  label: string;
  icon: LucideIcon;
}

export type SectionId =
  | "general"
  | "appearance"
  | "ai"
  | "builder"
  | "notifications"
  | "keyboard"
  | "connections"
  | "about";
