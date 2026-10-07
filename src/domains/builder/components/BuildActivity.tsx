import { Link } from "@tanstack/react-router";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/utils/cn";
import { TerminalSquare, ArrowRight, Bot, ServerCog } from "lucide-react";
import { timeAgo } from "@/shared/utils/time";
import { useSystemActivity } from "@/app/read-models";
import type { BuilderState } from "../hooks/useBuilderState";

const DEMO_DOT: Record<string, string> = {
  working: "bg-primary",
  completed: "bg-success",
  blocked: "bg-destructive",
  waiting: "bg-warning",
  thinking: "bg-primary/60",
  idle: "bg-muted-foreground/40",
};

export function BuildActivity({ state }: { state: BuilderState }) {
  const { realProject, activityState } = state;
  const derived = useSystemActivity(realProject?.id);
  const demoFeed = activityState.slice(0, 30);

  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <TerminalSquare className="h-3.5 w-3.5 text-muted-foreground" />
          <h3 className="text-xs font-medium uppercase tracking-widest">Activity</h3>
          {!realProject && <Badge variant="outline" className="text-[9px] h-4 font-mono">Demo feed</Badge>}
        </div>
        {realProject ? (
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
            <Link to="/projects/$id/$section" params={{ id: realProject.id, section: "activity" }}>
              Full log <ArrowRight className="h-3 w-3" />
            </Link>
          </Button>
        ) : (
          <span className="text-[10px] text-muted-foreground font-mono">{demoFeed.length} events</span>
        )}
      </div>
      <div className="divide-y divide-border max-h-80 overflow-y-auto">
        {realProject ? (
          derived.length === 0 ? (
            <p className="px-4 py-6 text-xs text-muted-foreground">
              No recorded activity for this project yet. Completing tasks or editing knowledge and memories will show up here.
            </p>
          ) : (
            derived.slice(0, 30).map((e) => (
              <div key={e.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-accent/20 transition-colors min-w-0">
                <Badge variant="outline" className={cn("text-[9px] h-5 gap-1 shrink-0 font-normal", e.origin === "agent" ? "border-primary/30 text-primary" : "text-muted-foreground")}>
                  {e.origin === "agent" ? <Bot className="h-2.5 w-2.5" /> : <ServerCog className="h-2.5 w-2.5" />}
                  {e.origin === "agent" ? "Agent" : "System"}
                </Badge>
                <p className="flex-1 min-w-0 text-xs truncate text-foreground/90">
                  {e.origin === "agent" && <span className="font-medium">{e.agent} </span>}
                  {e.text} <span className="text-muted-foreground">{e.origin === "agent" ? "" : e.target}</span>
                </p>
                <span className="text-[10px] text-muted-foreground font-mono shrink-0">{timeAgo(e.at)}</span>
              </div>
            ))
          )
        ) : (
          demoFeed.map((e, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-2.5 hover:bg-accent/20 transition-colors min-w-0">
              <span className="font-mono text-[10px] text-muted-foreground w-10 shrink-0">{e.time}</span>
              <div className={cn("h-1.5 w-1.5 rounded-full shrink-0", DEMO_DOT[e.tone])} />
              <Badge variant="outline" className="text-[10px] h-5 font-mono shrink-0">{e.agent}</Badge>
              <p className="flex-1 text-xs truncate text-foreground/90">{e.text}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
