import type { LucideIcon } from "lucide-react";

export interface Skill {
  name: string;
  level: number;
  xp: number;
  tier: string;
  category: string;
  trend: string;
}

export interface LearningResource {
  title: string;
  progress: number;
  source: string;
}

export interface SkillSummaryTile {
  label: string;
  value: string;
  icon: LucideIcon;
  sub: string;
}
