import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { Notification, NotificationSeverity } from "../types/notification.types";

const severityStyles: Record<NotificationSeverity, { bg: string; text: string; Icon: typeof AlertCircle }> = {
  critical: { bg: "bg-destructive/10", text: "text-destructive", Icon: AlertCircle },
  important: { bg: "bg-warning/10", text: "text-warning", Icon: AlertTriangle },
  info: { bg: "bg-primary/10", text: "text-primary", Icon: Info },
  success: { bg: "bg-success/10", text: "text-success", Icon: CheckCircle2 },
};

export function NotificationRow({ n, onOpen }: { n: Notification; onOpen: (n: Notification) => void }) {
  const sev = severityStyles[n.severity];
  const SevIcon = sev.Icon;
  return (
    <button
      onClick={() => onOpen(n)}
      className={`group w-full flex gap-3 px-5 py-3 hover:bg-accent/30 text-left transition-colors ${!n.read ? "bg-primary/[0.04]" : ""}`}>
      <div className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${sev.bg}`}>
        <SevIcon className={`h-3.5 w-3.5 ${sev.text}`} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className={`truncate text-xs leading-tight ${!n.read ? "font-semibold" : "font-medium text-foreground/90"}`}>{n.title}</p>
          <span className="text-[10px] text-muted-foreground font-mono shrink-0 tabular-nums mt-0.5">{n.time}</span>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground leading-snug">{n.description}</p>
      </div>
      {!n.read && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
    </button>
  );
}
