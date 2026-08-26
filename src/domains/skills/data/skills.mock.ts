import { Award, Target, TrendingUp } from "lucide-react";
import type { LearningResource, Skill, SkillSummaryTile } from "../types/skill.types";

export const skills: Skill[] = [
  { name: "React & TypeScript", level: 92, xp: 4820, tier: "Expert", category: "Engineering", trend: "+12" },
  { name: "System design", level: 78, xp: 3200, tier: "Advanced", category: "Engineering", trend: "+8" },
  { name: "Prompt engineering", level: 86, xp: 4100, tier: "Advanced", category: "AI", trend: "+24" },
  { name: "Product strategy", level: 64, xp: 2400, tier: "Intermediate", category: "Product", trend: "+5" },
  { name: "UI/UX design", level: 71, xp: 2900, tier: "Advanced", category: "Design", trend: "+9" },
  { name: "Go", level: 38, xp: 1100, tier: "Beginner", category: "Engineering", trend: "+18" },
];

export const learning: LearningResource[] = [
  { title: "Rust for TypeScript devs", progress: 45, source: "Book" },
  { title: "Designing data-intensive applications", progress: 72, source: "Book" },
  { title: "Building agentic systems", progress: 28, source: "Course" },
];

export const skillSummary: SkillSummaryTile[] = [
  { label: "Total XP", value: "18,520", icon: Award, sub: "Level 24" },
  { label: "Skills tracked", value: "14", icon: Target, sub: "3 at expert" },
  { label: "This week", value: "+76 XP", icon: TrendingUp, sub: "+12% vs last week" },
];
