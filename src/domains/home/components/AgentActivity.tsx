import { useNavigate } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { timeAgo } from "@/shared/utils/time";
import { agentIdentity, type ActivityItem } from "@/app/read-models";

type Props = {
  events: ActivityItem[];
  reviewed: string[];
  toggleReviewed: (id: string) => void;
};

export function AgentActivity({ events, reviewed, toggleReviewed }: Props) {
  const navigate = useNavigate();
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-primary/10">
            <Sparkles className="h-3 w-3 text-primary" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-xs font-medium uppercase tracking-wider">Agent activity</h3>
            <p className="text-[10px] text-muted-foreground">Configuration activity only · no autonomous execution</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 shrink-0 text-[10.5px] text-muted-foreground"
          onClick={() => navigate({ to: "/agents" })}
        >
          Agent Center
        </Button>
      </div>
      {events.length === 0 ? (
        <div className="px-4 py-6 text-center">
          <p className="text-[11.5px] text-muted-foreground">No recent agent activity.</p>
          <p className="mt-1 text-[10.5px] text-muted-foreground/70">Assign an agent to a project from the Agent Center.</p>
        </div>
      ) : (
        <div className="divide-y divide-border/60">
          {events.map((e) => {
            const isReviewed = reviewed.includes(e.id);
            const identity = agentIdentity(e.agentRole, e.agentIcon);
            return (
              <div key={e.id} className={`group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-accent/20 ${isReviewed ? "opacity-55" : ""}`}>
                <div className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${identity.tile}`} aria-hidden="true">
                  <identity.Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-[12.5px] font-medium leading-tight text-foreground">{e.text}</p>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{timeAgo(e.at)}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[9.5px] text-muted-foreground">
                      <identity.Icon className={`h-2.5 w-2.5 ${identity.accent}`} aria-hidden="true" /> {e.agent ?? e.target}
                      {e.agentRole && <span className="text-muted-foreground/70">· {e.agentRole}</span>}
                    </span>
                    {e.projectName && (
                      <button
                        onClick={() => e.projectId && navigate({ to: "/projects/$id", params: { id: e.projectId } })}
                        className="inline-flex items-center rounded-full border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[9.5px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        {e.projectName}
                      </button>
                    )}
                    <button
                      onClick={() => toggleReviewed(e.id)}
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      {isReviewed ? "Reviewed" : "Mark as reviewed"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
