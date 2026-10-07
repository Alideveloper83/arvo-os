import { Link } from "@tanstack/react-router";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/utils/cn";
import { Cpu, Bot } from "lucide-react";
import { timeAgo } from "@/shared/utils/time";
import type { BuilderState } from "../hooks/useBuilderState";

const STATUS_TONE: Record<string, string> = {
  active: "text-success border-success/30 bg-success/10",
  paused: "text-warning border-warning/30 bg-warning/10",
  draft: "text-muted-foreground border-border bg-muted/40",
  idle: "text-muted-foreground border-border bg-muted/40",
};

export function AgentOrchestra({ state }: { state: BuilderState }) {
  const { scopedAgents, agentsActive, realProject } = state;

  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
          <h3 className="text-xs font-medium uppercase tracking-widest">Agents</h3>
          <Badge variant="secondary" className="text-[10px]">
            {agentsActive} of {scopedAgents.length} active
          </Badge>
        </div>
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
          <Link to="/agents">
            Agent Center <Bot className="h-3 w-3" />
          </Link>
        </Button>
      </div>
      {scopedAgents.length === 0 ? (
        <p className="px-4 py-6 text-xs text-muted-foreground">
          No agents on this scope yet. Assign agents to this project from the Agent Center.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-border/60">
          {scopedAgents.map((a) => {
            const last = a.activity[0];
            return (
              <div key={a.id} className="bg-card p-3 hover:bg-accent/10 transition-colors">
                <div className="flex items-start gap-2.5">
                  <div className={cn(
                    "grid h-8 w-8 place-items-center rounded-lg shrink-0",
                    a.status === "active" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
                  )}>
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[13px] font-medium truncate">{a.name}</p>
                      <span className="font-mono text-[9px] text-muted-foreground">{a.role}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">{a.specialization}</p>
                  </div>
                  <Badge variant="outline" className={cn("text-[9px] h-4 px-1.5 capitalize shrink-0", STATUS_TONE[a.status])}>
                    {a.status}
                  </Badge>
                </div>
                <div className="mt-2 pl-10">
                  <p className="text-[11px] text-foreground/70 truncate">
                    {last ? last.text : a.lastActiveAt ? `Last seen ${timeAgo(a.lastActiveAt)}` : "Hasn't run yet"}
                  </p>
                  {last && (
                    <p className="text-[10px] text-muted-foreground mt-0.5">{timeAgo(last.at)}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!realProject && (
        <p className="px-4 py-2.5 border-t border-border text-[10px] text-muted-foreground">
          Workspace-wide roster — open Forge from a project to see only its agents.
        </p>
      )}
    </section>
  );
}
