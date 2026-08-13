import type { Project, TaskItem } from "../types/project.types";

export const initialProjects: Project[] = [
  { id: "p1", name: "Arvo Platform", description: "Core OS — agents, workspace, builder", progress: 68, status: "active", health: "attention", updatedAt: "2h ago", lastOpened: "2h ago", lastAiActivity: "PRD waiting review", aiActive: true, tasks: { total: 24, done: 17 }, icon: "🧠", pinned: true, velocity: 8, category: "Product", stage: "Building", currentTask: "Builder Workspace scaffolding", resumeAction: "Review generated UI", eta: "2h 14m" },
  { id: "p2", name: "Student Budget Tracker", description: "Personal finance app for students", progress: 42, status: "active", health: "healthy", updatedAt: "Yesterday", lastOpened: "Yesterday", lastAiActivity: "Authentication completed", aiActive: false, tasks: { total: 18, done: 8 }, icon: "💸", pinned: true, velocity: 5, category: "Product", stage: "Building", currentTask: "Wire Plaid sandbox", resumeAction: "Continue Dashboard", eta: "6h 40m" },
  { id: "p3", name: "ExamReady", description: "AI exam prep platform", progress: 88, status: "planning", health: "healthy", updatedAt: "3d ago", lastOpened: "3d ago", lastAiActivity: "Research completed", aiActive: false, tasks: { total: 12, done: 11 }, icon: "📚", velocity: 3, category: "Product", stage: "Reviewing", currentTask: "Final launch polish", resumeAction: "Deploy Project", eta: "45m" },
  { id: "p4", name: "GradeMate", description: "Grading assistant for teachers", progress: 24, status: "paused", health: "risk", updatedAt: "1w ago", lastOpened: "1w ago", lastAiActivity: "Paused — awaiting spec", aiActive: false, tasks: { total: 16, done: 3 }, icon: "✏️", archived: true, velocity: 0, category: "Product", stage: "Paused", currentTask: "Awaiting spec", resumeAction: "Resume project", eta: "—" },
];

export const initialTasks: TaskItem[] = [
  { id: "t1", title: "Finish Builder Workspace design", due: "Today", done: false, projectId: "p1", priority: "high" },
  { id: "t2", title: "Review Q1 roadmap with Maya", due: "Today", done: false, projectId: "p1", priority: "med" },
  { id: "t3", title: "Wire Plaid sandbox", due: "Tomorrow", done: false, projectId: "p2", priority: "high" },
  { id: "t4", title: "Draft launch tweet thread", due: "Fri", done: true, projectId: "p3", priority: "low" },
];
