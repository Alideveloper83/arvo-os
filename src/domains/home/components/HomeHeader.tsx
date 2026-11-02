import { Link, useNavigate } from "@tanstack/react-router";
import { Sparkles, ChevronRight, CircleDot, Inbox } from "lucide-react";
import { toneMap } from "../data/home.ui";
import { greeting } from "../utils/home.utils";
import type { InsightItem } from "../types/home.types";

export function HomeHeader({
  name,
  today,
  insight,
  statusChips,
}: {
  name: string;
  today: string;
  insight: InsightItem;
  statusChips: InsightItem[];
}) {
  const navigate = useNavigate();
  return (
    <>
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success animate-pulse" />
            {/* Home has no visible page title by design, so the greeting line
                carries the screen's level-1 heading for assistive tech. */}
            <h1 className="min-w-0 truncate text-[11px] font-mono text-muted-foreground">
              {greeting()}, <span className="text-foreground/90">{name}</span>
              {today && (
                <>
                  <span className="mx-1.5 text-muted-foreground/40">/</span>
                  {today}
                </>
              )}
            </h1>
          </div>
          <button
            onClick={() => navigate({ to: insight.path })}
            className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-md text-left text-[12.5px] text-foreground/90 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <Sparkles className="h-3 w-3 shrink-0 text-primary" />
            <span key={insight.id} className="animate-fade-in truncate">{insight.text}</span>
            <ChevronRight className="h-3 w-3 shrink-0 opacity-50" />
          </button>
        </div>
      </div>

      {/* Status chips — derived from the task board, agents, memory and knowledge stores */}
      <div className="mb-3 -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {statusChips.map((s) => (
          <button
            key={s.id}
            onClick={() => navigate({ to: s.path })}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] transition-transform hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${toneMap[s.tone]}`}
          >
            <CircleDot className="h-2.5 w-2.5" />
            {s.text}
          </button>
        ))}
        <Link
          to="/inbox"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[10.5px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <Inbox className="h-2.5 w-2.5" />
          View Inbox →
        </Link>
      </div>
    </>
  );
}
