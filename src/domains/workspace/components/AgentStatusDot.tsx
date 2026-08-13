import type { AgentStatus } from "../types/workspace.types";

export function AgentStatusDot({ status }: { status: AgentStatus }) {
  if (status === "working") return <span className="relative flex h-2 w-2 shrink-0"><span className="absolute inline-flex h-full w-full rounded-full bg-success/60 animate-ping" /><span className="relative inline-flex h-2 w-2 rounded-full bg-success" /></span>;
  if (status === "thinking") return <span className="h-2 w-2 rounded-full bg-primary animate-pulse shrink-0" />;
  if (status === "queued") return <span className="h-2 w-2 rounded-full bg-warning shrink-0" />;
  if (status === "done") return <span className="h-2 w-2 rounded-full bg-success/60 shrink-0" />;
  return <span className="h-2 w-2 rounded-full bg-muted-foreground/40 shrink-0" />;
}
