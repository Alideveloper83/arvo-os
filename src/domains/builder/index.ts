// Public API for the Builder domain.

export { BuilderScreen } from "./components/BuilderScreen";

export { useBuilderState } from "./hooks/useBuilderState";
export type { BuilderState } from "./hooks/useBuilderState";
export { useBuilderActions } from "./hooks/useBuilderActions";
export { useAgentSimulation } from "./hooks/useAgentSimulation";

export * from "./data/builder.mock";
export * from "./data/agents.mock";
export * from "./data/artifacts.mock";

export type { StageId, StageStatus, Stage, ActivityEntry, ToolItem, HealthMetric, MemoryItem, Recommendation, ModelOption } from "./types/builder.types";
export type { AgentStatus, Agent } from "./types/agent.types";
export type { ArtifactStatus, Artifact, ArtifactsByStage, ArtifactAction, ArtifactPreview } from "./types/artifact.types";

export { computeOverallProgress, computeOverallHealth, nowTime } from "./utils/builder.utils";
export { routeExplanation } from "./utils/router.utils";
