import type { LucideIcon } from "lucide-react";

export type OnboardingRoleId = "developer" | "founder" | "creator" | "student" | "agency";
export type AiPreference = "fast" | "balanced" | "quality";

export type OnboardingGoal = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

export type OnboardingTool = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

export type OnboardingTemplate = {
  id: string;
  label: string;
  description: string;
  icon: string;
};

export type RoleConfig = {
  id: OnboardingRoleId;
  label: string;
  description: string;
  icon: LucideIcon;
  goals: OnboardingGoal[];
  recommendedTools: string[];
  recommendedTemplates: OnboardingTemplate[];
};