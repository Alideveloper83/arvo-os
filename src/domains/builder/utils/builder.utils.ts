import type { Stage } from "../types/builder.types";
import type { HealthMetric } from "../types/builder.types";

export function computeOverallProgress(stagesState: Stage[]): number {
  return Math.round(stagesState.reduce((a, s) => a + s.progress, 0) / stagesState.length);
}

export function computeOverallHealth(health: HealthMetric[]): number {
  return Math.round(health.reduce((a, h) => a + h.value, 0) / health.length);
}

export function nowTime(): string {
  return new Date().toTimeString().slice(0, 5);
}
