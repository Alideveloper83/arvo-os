import { AgentStatusDot } from "./AgentStatusDot";
import type { Agent } from "../types/workspace.types";

export function LiveAgentStrip({ agents }: { agents: Agent[] }) {
  return (
    <div className="rounded-xl border border-border bg-card/60 p-3 space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-muted-foreground font-mono">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full rounded-full bg-primary/50 animate-ping" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
        </span>
        Agents at work
      </div>
      <div className="grid gap-1.5">
        {agents.map((a) => (
          <div key={a.id} className="flex items-center gap-2.5 text-[12px]">
            <AgentStatusDot status={a.status} />
            <span className="font-medium text-foreground/90">{a.name}</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground truncate">{a.task ?? a.role}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
