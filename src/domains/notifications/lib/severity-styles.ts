import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { NotificationSeverity } from "../types/notification.types";

export const severityStyles: Record<
  NotificationSeverity,
  { dot: string; text: string; bg: string; Icon: typeof AlertCircle }
> = {
  critical: { dot: "bg-destructive", text: "text-destructive", bg: "bg-destructive/10", Icon: AlertCircle },
  important: { dot: "bg-warning", text: "text-warning", bg: "bg-warning/10", Icon: AlertTriangle },
  info: { dot: "bg-primary", text: "text-primary", bg: "bg-primary/10", Icon: Info },
  success: { dot: "bg-success", text: "text-success", bg: "bg-success/10", Icon: CheckCircle2 },
};
