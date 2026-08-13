import { CheckCircle2, AlertTriangle, AlertCircle } from "lucide-react";
import type { ProjectHealth } from "../types/project.types";

export const healthMap: Record<ProjectHealth, { label: string; color: string; bg: string; dot: string; Icon: typeof CheckCircle2 }> = {
  healthy:   { label: "Healthy",   color: "text-success",     bg: "bg-success/10",     dot: "bg-success",     Icon: CheckCircle2 },
  attention: { label: "Attention", color: "text-warning",     bg: "bg-warning/10",     dot: "bg-warning",     Icon: AlertTriangle },
  risk:      { label: "At risk",   color: "text-destructive", bg: "bg-destructive/10", dot: "bg-destructive", Icon: AlertCircle },
};
