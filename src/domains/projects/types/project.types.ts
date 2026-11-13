import type { UserOwnedRecord } from "@/shared/types/record-contract";

export type ProjectHealth = "healthy" | "attention" | "risk";
export type ProjectStatus = "active" | "planning" | "shipped" | "paused";
/**
 * Board position. "Deploying" is retired vocabulary the fixtures still carry:
 * this build has no deploy step, so nothing may present it as a stage. Surfaces
 * render the value derived in `state/project-signals.ts`, never `Project.stage`.
 */
export type ProjectStage =
  | "Discovery"
  | "Planning"
  | "Building"
  | "Reviewing"
  | "Deploying"
  | "Shipped"
  | "Complete"
  | "Paused";

export type ProjectVisibility = "private" | "workspace" | "public";

/**
 * Persisted project metadata. `health`, `stage`, `resumeAction`, `progress`,
 * `currentTask`, `eta`, `velocity`, `updatedAt` and `lastOpened` are legacy
 * fixture fields — every one of them is written at creation and never updated
 * again, so they describe the seed, not the board. Screens read the derived
 * equivalents on `ProjectSnapshot` (`state/project-signals.ts`) instead; the
 * fields stay here because they are part of the stored document's shape.
 */
export type Project = {
  id: string;
  origin?: import("@/shared/types/record-contract").RecordOrigin;
  name: string;
  description: string;
  progress: number;
  status: ProjectStatus;
  health: ProjectHealth;
  updatedAt: string;
  lastOpened: string;
  lastAiActivity: string;
  aiActive: boolean;
  icon: string;
  pinned?: boolean;
  archived?: boolean;
  velocity?: number;
  category?: string;
  visibility?: ProjectVisibility;
  createdAt?: string;
  stage: ProjectStage;
  currentTask: string;
  resumeAction: string;
  eta?: string;
};

/**
 * Production contract. `Project` remains the legacy-compatible browser shape
 * until an authenticated repository and migration adapter exist.
 */
export type ProjectRecord = Project & UserOwnedRecord;

export type ProjectAction =
  | "open"
  | "open-builder"
  | "rename"
  | "duplicate"
  | "pin"
  | "archive"
  | "delete";
