export type ProjectHealth = "healthy" | "attention" | "risk";
export type ProjectStatus = "active" | "planning" | "shipped" | "paused";
export type ProjectStage =
  | "Discovery"
  | "Planning"
  | "Building"
  | "Reviewing"
  | "Deploying"
  | "Shipped"
  | "Paused";

export type Project = {
  id: string;
  name: string;
  description: string;
  progress: number;
  status: ProjectStatus;
  health: ProjectHealth;
  updatedAt: string;
  lastOpened: string;
  lastAiActivity: string;
  aiActive: boolean;
  tasks: { total: number; done: number };
  icon: string;
  pinned?: boolean;
  archived?: boolean;
  velocity?: number;
  category?: string;
  stage: ProjectStage;
  currentTask: string;
  resumeAction: string;
  eta?: string;
};

export type TaskPriority = "low" | "med" | "high";

export type TaskItem = {
  id: string;
  title: string;
  due: string;
  done: boolean;
  projectId: string;
  priority: TaskPriority;
};

export type ProjectAction =
  | "open"
  | "open-builder"
  | "rename"
  | "duplicate"
  | "pin"
  | "archive"
  | "delete";
