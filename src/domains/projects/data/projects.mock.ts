import type { Project } from "../types/project.types";

/**
 * The single seeded demo project. Earlier builds shipped three more (a budget
 * tracker, an exam-prep app and a grading tool) purely to populate the lists;
 * they are retired, and `RETIRED_DEMO_SEEDS` records their identities so the
 * registry can prune them out of a browser that persisted them before this
 * change. New projects are created by the user and get generated ids, so the
 * retired list can never match one of them.
 */
export const initialProjects: Project[] = [
  { id: "p1", name: "Arvo Platform", description: "Core OS — agents, workspace, Forge", progress: 68, status: "active", health: "attention", updatedAt: "2h ago", lastOpened: "2h ago", lastAiActivity: "PRD waiting review", aiActive: true, icon: "🧠", pinned: true, velocity: 8, category: "Product", stage: "Building", currentTask: "Forge Workspace scaffolding", resumeAction: "Review generated UI", eta: "2h 14m" },
];

/** Demo seeds retired in favour of one coherent sample project. */
export const RETIRED_DEMO_SEEDS = {
  projectIds: ["p2", "p3", "p4"],
  projectNames: ["Student Budget Tracker", "ExamReady", "GradeMate"],
} as const;
