import type { StageId } from "./builder.types";

export type ArtifactStatus = "ready" | "draft" | "generating";

export type Artifact = {
  name: string;
  kind: string;
  updated: string;
  version: string;
  status: ArtifactStatus;
};

export type ArtifactsByStage = Record<StageId, Artifact[]>;

export type ArtifactAction =
  | "Preview" | "Copy" | "Regenerate" | "Send to AI" | "Export" | "History"
  | "Edit" | "Duplicate" | "Send to Lovable" | "Send to v0" | "Send to Cursor" | "Delete";

export type ArtifactPreview = { name: string; kind: string; body: string };
