import { useNavigate } from "@tanstack/react-router";
import { Activity, Bot } from "lucide-react";
import { timelineIcons, timelineTones } from "../data/home.ui";
import type { ActivityItem } from "../types/home.types";

export type TimelineBucket = { key: string; label: string; items: ActivityItem[] };

export function HomeTimeline({ buckets }: { buckets: TimelineBucket[] }) {
  const navigate = useNavigate();
  return (
    <section>
      <div className="mb-3 flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-muted-foreground" />
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Timeline</h2>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground">Last 7 days</span>
      </div>
      <div className="space-y-5">
        {buckets.map((g) => (
          <div key={g.key}>
            <div className="mb-2 flex items-center gap-2 px-0.5">
              <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground/70">{g.label}</span>
              <span className="font-mono text-[10px] tabular-nums text-muted-foreground/50">{g.items.length}</span>
            </div>
            <ol className="relative">
              <div aria-hidden className="absolute left-[11px] top-2 bottom-2 w-px bg-border" />
              {g.items.map((a) => {
                const Icon = timelineIcons[a.kind] || Bot;
                return (
                  <li key={a.id}>
                    <button
                      onClick={() => a.path && navigate({ to: a.path })}
                      className="group relative -mx-2 flex w-full items-start gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <div className={`relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full ring-4 ring-background ${timelineTones[a.kind]}`}>
                        <Icon className="h-3 w-3" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] leading-snug">
                          <span className="text-muted-foreground">{a.text} </span>
                          <span className="font-medium text-foreground">{a.target}</span>
                        </p>
                        <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground/80">
                          {a.agent && <span className="text-muted-foreground">{a.agent} · </span>}
                          {a.detail}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{a.stamp ?? a.time}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
