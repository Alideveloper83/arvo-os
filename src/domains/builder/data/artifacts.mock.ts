import type { ArtifactsByStage } from "../types/artifact.types";

export const artifacts: ArtifactsByStage = {
  idea: [
    { name: "Product Vision", kind: "Doc", updated: "2d", version: "v1.2", status: "ready" },
    { name: "PRD", kind: "Doc", updated: "2d", version: "v1.0", status: "ready" },
    { name: "Feature Priorities", kind: "List", updated: "2d", version: "v1.1", status: "ready" },
    { name: "Roadmap", kind: "Timeline", updated: "1d", version: "v1.0", status: "ready" },
  ],
  planning: [
    { name: "User Stories", kind: "List", updated: "1d", version: "v1.3", status: "ready" },
    { name: "Database Schema", kind: "SQL", updated: "18h", version: "v2.0", status: "ready" },
    { name: "API Contract", kind: "OpenAPI", updated: "12h", version: "v1.1", status: "ready" },
    { name: "UI Requirements", kind: "Doc", updated: "10h", version: "v1.0", status: "ready" },
  ],
  design: [
    { name: "Design Brief", kind: "Doc", updated: "3h", version: "v1.0", status: "ready" },
    { name: "Lovable Prompt", kind: "Prompt", updated: "42m", version: "v2.1", status: "ready" },
    { name: "v0 Prompt", kind: "Prompt", updated: "8m", version: "v0.4", status: "generating" },
    { name: "Figma Spec", kind: "Figma", updated: "—", version: "—", status: "draft" },
    { name: "Brand Guidelines", kind: "Doc", updated: "1d", version: "v1.0", status: "ready" },
  ],
  development: [],
  testing: [],
  deployment: [],
  monitoring: [],
};
