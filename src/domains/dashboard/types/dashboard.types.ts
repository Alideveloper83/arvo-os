import type { LucideIcon } from "lucide-react";

export interface DashboardStat {
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down";
  icon: LucideIcon;
}

export interface DashboardActivityEntry {
  id: string;
  user: string;
  action: string;
  target: string;
  time: string;
}

export interface FocusBlock {
  label: string;
  value: number;
}
