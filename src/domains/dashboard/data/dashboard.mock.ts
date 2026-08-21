import { Clock, CheckSquare, FolderKanban, Sparkles } from "lucide-react";
import type { DashboardActivityEntry, DashboardStat, FocusBlock } from "../types/dashboard.types";

export const dashboardStats: DashboardStat[] = [
  { label: "Active projects", value: "12", delta: "+2", trend: "up", icon: FolderKanban },
  { label: "Tasks completed", value: "184", delta: "+24", trend: "up", icon: CheckSquare },
  { label: "AI runs this week", value: "1,284", delta: "+38%", trend: "up", icon: Sparkles },
  { label: "Focus time", value: "26h", delta: "-2h", trend: "down", icon: Clock },
];

export const dashboardActivity: DashboardActivityEntry[] = [
  { id: "d1", user: "AK", action: "deployed", target: "arvo-landing", time: "2m ago" },
  { id: "d2", user: "JS", action: "completed", target: "Design review", time: "1h ago" },
  { id: "d3", user: "AI", action: "ran workflow", target: "Weekly digest", time: "2h ago" },
  { id: "d4", user: "MC", action: "commented on", target: "Q1 Roadmap", time: "3h ago" },
  { id: "d5", user: "AK", action: "created", target: "Onboarding flow", time: "5h ago" },
];

export const activitySeries = [40, 65, 45, 80, 55, 90, 70, 85, 60, 95, 75, 100, 88, 92];

export const focusBlocks: FocusBlock[] = [
  { label: "Design", value: 72 },
  { label: "Engineering", value: 45 },
  { label: "Meetings", value: 28 },
];

export const aiSuggestions = [
  "Summarize this week's PRs",
  "Schedule deep work blocks",
  "Draft your weekly review",
];
