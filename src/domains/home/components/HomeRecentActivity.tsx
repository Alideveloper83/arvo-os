import { Link, useNavigate } from "@tanstack/react-router";
import { Activity } from "lucide-react";
import { timeAgo } from "@/shared/utils/time";
import { timelineIcons, timelineTones } from "../data/home.ui";
import type { ActivityItem } from "@/app/read-models";

/** `""` is the project Overview — it is the `/projects/$id` route, not a section. */
const domainSection: Record<ActivityItem["domain"], "tasks" | "knowledge" | "memory" | "agents" | ""> = {
  task: "tasks",
  knowledge: "knowledge",
  memory: "memory",
  agent: "agents",
  project: "",
};

const globalRoute: Record<ActivityItem["domain"], "/tasks" | "/knowledge" | "/memory" | "/agents" | "/projects"> = {
  task: "/tasks",
  knowledge: "/knowledge",
  memory: "/memory",
  agent: "/agents",
  project: "/projects",
};

/**
 * Compact preview of the system activity feed. Home shows the latest four
 * events only — the full feed with filters and read-state lives at /inbox.
 */
export function HomeRecentActivity({ events }: { events: ActivityItem[] }) {
  const navigate = useNavigate();

  if (events.length === 0) return null;

  const openEvent = (a: ActivityItem) => {
    if (a.projectId && a.domain !== "agent") {
      const section = domainSection[a.domain];
      if (section) navigate({ to: "/projects/$id/$section", params: { id: a.projectId, section } });
      else navigate({ to: "/projects/$id", params: { id: a.projectId } });
      return;
    }
    if (a.domain === "agent") {
      navigate({ to: "/agents" });
      return;
    }
    navigate({ to: globalRoute[a.domain] });
  };

  return (
    <section>
      <div className="mb-3 flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-muted-foreground" />
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Recent activity</h2>
        </div>
        <Link to="/inbox" className="text-[11px] text-primary hover:underline underline-offset-2">
          View all →
        </Link>
      </div>
      <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border bg-card">
        {events.map((a) => {
          const Icon = timelineIcons[a.domain];
          return (
            <button
              key={a.id}
              onClick={() => openEvent(a)}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
            >
              <div className={`grid h-6 w-6 shrink-0 place-items-center rounded-md ${timelineTones[a.domain]}`}>
                <Icon className="h-3 w-3" />
              </div>
              <p className="min-w-0 flex-1 truncate text-[12px] leading-snug">
                {a.origin === "agent" ? (
                  <>
                    <span className="font-medium text-foreground">{a.agent}</span>
                    <span className="text-muted-foreground"> {a.text}</span>
                  </>
                ) : (
                  <>
                    <span className="text-muted-foreground">{a.text} </span>
                    <span className="font-medium text-foreground">{a.target}</span>
                  </>
                )}
              </p>
              <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{timeAgo(a.at)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
