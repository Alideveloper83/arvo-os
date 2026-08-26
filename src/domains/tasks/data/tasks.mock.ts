import type { TaskColumnItem, TaskPriority } from "../types/task.types";

export const taskColumns: TaskColumnItem[] = [
  {
    name: "Backlog", count: 4,
    tasks: [
      { title: "Research vector DB providers", priority: "low", project: "Agent SDK", assignee: "JS", due: "Next week" },
      { title: "Audit accessibility on landing", priority: "med", project: "Landing v2", assignee: "MC", due: "Friday" },
      { title: "Draft public API spec", priority: "med", project: "API", assignee: "AK", due: "Jun 22" },
      { title: "Sketch mobile widgets", priority: "low", project: "Mobile", assignee: "MC", due: "—" },
    ],
  },
  {
    name: "In progress", count: 3,
    tasks: [
      { title: "Build sidebar nav component", priority: "high", project: "Landing v2", assignee: "AK", due: "Today" },
      { title: "Implement agent retry logic", priority: "high", project: "Agent SDK", assignee: "JS", due: "Tomorrow" },
      { title: "Add knowledge embeddings worker", priority: "med", project: "Knowledge", assignee: "DR", due: "Jun 18" },
    ],
  },
  {
    name: "In review", count: 2,
    tasks: [
      { title: "Onboarding step transitions", priority: "med", project: "Onboarding", assignee: "JS", due: "Today" },
      { title: "Skill graph zoom UX", priority: "low", project: "Knowledge", assignee: "MC", due: "Today" },
    ],
  },
  {
    name: "Done", count: 5,
    tasks: [
      { title: "Set up design tokens", priority: "high", project: "Landing v2", assignee: "AK", due: "Yesterday" },
      { title: "Wire up auth pages", priority: "med", project: "Landing v2", assignee: "AK", due: "Yesterday" },
    ],
  },
];

export const priorityColor: Record<TaskPriority, string> = {
  high: "text-destructive",
  med: "text-warning",
  low: "text-muted-foreground",
};
