import { useNavigate } from "@tanstack/react-router";
import { Sparkles, RefreshCw, Bot, ArrowRight, Check } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { initialCommandCenter } from "../data/home.mock";
import { ccKindMap } from "../data/home.ui";

type Props = {
  reviewed: string[];
  toggleReviewed: (id: string) => void;
  refresh: () => void;
  refreshing: boolean;
};

export function AgentActivity({ reviewed, toggleReviewed, refresh, refreshing }: Props) {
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
            <p className="truncate text-[10px] text-muted-foreground">What your agents did while you were away</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" aria-label="Refresh agent activity" className="h-7 w-7 shrink-0" onClick={refresh} disabled={refreshing}>
          <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
        </Button>
      </div>
      <div className="divide-y divide-border/60">
        {initialCommandCenter.map((c) => {
          const { Icon, tone } = ccKindMap[c.kind];
          const isReviewed = reviewed.includes(c.id);
          return (
            <div key={c.id} className={`group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-accent/20 ${isReviewed ? "opacity-55" : ""}`}>
              <div className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${tone}`}>
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-[12.5px] font-medium leading-tight text-foreground">{c.title}</p>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{c.time}</span>
                </div>
                <p className="mt-0.5 truncate text-[11px] leading-snug text-muted-foreground">{c.detail}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[9.5px] text-muted-foreground">
                    <Bot className="h-2.5 w-2.5" /> {c.agent}
                  </span>
                  {c.suggested && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 gap-1 px-2 text-[10.5px] text-primary hover:bg-primary/10 hover:text-primary"
                      onClick={() => c.suggested?.path && navigate({ to: c.suggested.path })}
                    >
                      {c.suggested.label} <ArrowRight className="h-2.5 w-2.5" />
                    </Button>
                  )}
                  <button
                    onClick={() => toggleReviewed(c.id)}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <Check className="h-2.5 w-2.5" /> {isReviewed ? "Reviewed" : "Mark as reviewed"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
