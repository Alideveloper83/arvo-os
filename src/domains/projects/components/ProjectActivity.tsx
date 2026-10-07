import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bot, ServerCog } from "lucide-react";
import { bucketActivity, useSystemActivity, type ActivityItem } from "@/app/read-models";
import { timeAgo } from "@/shared/utils/time";

type Filter = "all" | "agent" | "system";

const filters: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "agent", label: "Agent" },
  { key: "system", label: "System" },
];

const BUCKET_LABELS: Record<string, string> = {
  today: "Today", yesterday: "Yesterday", week: "This week", older: "Earlier",
};

function OriginBadge({ origin }: { origin: ActivityItem["origin"] }) {
  const isAgent = origin === "agent";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9.5px] font-mono uppercase tracking-wider ${isAgent ? "border-primary/30 bg-primary/10 text-primary" : "border-border/60 bg-muted/40 text-muted-foreground"}`}>
      {isAgent ? <Bot className="h-2.5 w-2.5" /> : <ServerCog className="h-2.5 w-2.5" />}
      {isAgent ? "Agent" : "System"}
    </span>
  );
}

/**
 * Project Activity — one derived feed with an explicit Agent-vs-System origin
 * badge per row; the two kinds are never blended into undifferentiated text.
 */
export function ProjectActivity({ projectId }: { projectId: string }) {
  const [filter, setFilter] = useState<Filter>("all");
  const feed = useSystemActivity(projectId);
  const shown = filter === "all" ? feed : feed.filter((e) => e.origin === filter);
  const buckets = bucketActivity(shown);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full border px-3 py-1 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${filter === f.key ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}
          >
            {f.label}
            <span className="ml-1.5 font-mono text-[10px] tabular-nums opacity-60">
              {f.key === "all" ? feed.length : feed.filter((e) => e.origin === f.key).length}
            </span>
          </button>
        ))}
        <Link to="/inbox" className="ml-auto shrink-0 text-[11px] text-primary hover:underline underline-offset-2">
          All activity in Inbox →
        </Link>
      </div>

      {buckets.length === 0 ? (
        <div className="rounded-xl border border-border bg-card px-4 py-10 text-center">
          <p className="text-[12px] text-muted-foreground">No {filter === "all" ? "" : `${filter} `}activity recorded for this project yet.</p>
          <p className="mt-1 text-[10.5px] text-muted-foreground/70">Events appear here as tasks complete and knowledge, memory and agents change.</p>
        </div>
      ) : (
        buckets.map((g) => (
          <div key={g.bucket} className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-border/60 px-4 py-2.5">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{BUCKET_LABELS[g.bucket]}</h3>
              <span className="font-mono text-[10px] tabular-nums text-muted-foreground/60">{g.items.length}</span>
            </div>
            <ul className="divide-y divide-border/50">
              {g.items.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-accent/40 transition-colors min-w-0">
                  <OriginBadge origin={a.origin} />
                  <p className="min-w-0 flex-1 truncate text-[12px]">
                    {a.origin === "agent" ? (
                      <><span className="font-medium">{a.agent}</span><span className="text-muted-foreground"> {a.text}</span></>
                    ) : (
                      <><span className="text-muted-foreground">{a.text} </span><span className="font-medium">{a.target}</span></>
                    )}
                  </p>
                  <span className="hidden shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground/60 sm:inline">{a.domain}</span>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{timeAgo(a.at)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}
