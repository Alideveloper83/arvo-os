import type { ActivityEntry, HealthMetric, MemoryItem, ModelOption, Recommendation, Stage, ToolItem } from "../types/builder.types";
import type { Artifact, ArtifactsByStage } from "../types/artifact.types";

export const stages: Stage[] = [];
export const activity: ActivityEntry[] = [];
export const tools: ToolItem[] = [];
export const initialRecos: Recommendation[] = [];
export const health: HealthMetric[] = [];
export const models: ModelOption[] = [];
export const artifacts: ArtifactsByStage = { idea: [], planning: [], design: [], development: [], testing: [], deployment: [], monitoring: [] };
export const memory: MemoryItem[] = [];
export const memoryDetails: Record<string, string[]> = {};
