import { Activity, Search } from "lucide-react";
import { timeAgo } from "@/shared/utils/time";
import { bucketLabels, feedIcons, feedTones } from "../data/inbox.ui";
import type { ActivityItem } from "@/app/read-models";

export type FeedBucket = { bucket: keyof typeof bucketLabels; items: ActivityItem[] };

interface ActivityFeedProps {
  buckets: FeedBucket[];
  isEmptyReason: "search" | "unread" | "filters" | "none";
  isRead: (id: string, at: string) => boolean;
  onMarkRead: (id: string) => void;
  onMarkUnread: (id: string) => void;
  onOpen: (a: ActivityItem) => void;
}

function Row({
  a, isRead, onMarkRead, onMarkUnread, onOpen,
}: {
  a: ActivityItem;
  isRead: boolean;
  onMarkRead: (id: string) => void;
  onMarkUnread: (id: string) => void;
  onOpen: (a: ActivityItem) => void;
}) {
  const Icon = feedIcons[a.domain];
  return (
    <div className={`group relative flex items-start gap-3 rounded-md py-2.5 pl-4 pr-2.5 transition-colors hover:bg-accent/25 ${!isRead ? "bg-primary/[0.03]" : ""}`}>
      {!isRead && (
        <span className="absolute left-0 top-1 bottom-1 w-0.5 rounded-full bg-primary" aria-hidden />
      )}
      <div className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md ${feedTones[a.domain]}`}>
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <button
          onClick={() => onOpen(a)}
          className="block w-full rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <p className={`truncate text-[12.5px] leading-snug ${!isRead ? "font-medium text-foreground" : "text-foreground/90"}`}>
            {a.origin === "agent" ? (
              <>
                <span className={isRead ? "font-medium" : "font-semibold"}>{a.agent}</span>
                <span className="text-muted-foreground"> {a.text}</span>
              </>
            ) : (
              <>
                <span className="text-muted-foreground">{a.text} </span>
                <span className={isRead ? "font-medium" : "font-semibold"}>{a.target}</span>
              </>
            )}
          </p>
          <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground/80">
            {a.projectName ?? (a.origin === "agent" ? "Workspace-wide" : "Workspace")}
          </p>
        </button>
        <div className="mt-1 flex items-center gap-3 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
          <button
            onClick={() => (isRead ? onMarkUnread(a.id) : onMarkRead(a.id))}
            className="text-[10.5px] text-primary hover:underline"
          >
            {isRead ? "Mark unread" : "Mark read"}
          </button>
        </div>
      </div>
      <span className="shrink-0 pt-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">
        {timeAgo(a.at)}
      </span>
    </div>
  );
}

export function ActivityFeed({
  buckets, isEmptyReason, isRead, onMarkRead, onMarkUnread, onOpen,
}: ActivityFeedProps) {
  if (buckets.length === 0) {
    const copy =
      isEmptyReason === "search"
        ? { title: "No activity matches your search.", sub: "Try a shorter phrase, or clear the filters below." }
        : isEmptyReason === "unread"
          ? { title: "You're all caught up.", sub: "New activity will appear here as it happens." }
          : isEmptyReason === "filters"
            ? { title: "No activity in this scope.", sub: "Widen the domain or project filter to see more." }
            : { title: "Nothing has happened yet.", sub: "Complete a task or add knowledge and it will appear here." };
    return (
      <section className="rounded-xl border border-border bg-card px-5 py-10 text-center">
        <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-muted">
          {isEmptyReason === "search"
            ? <Search className="h-4 w-4 text-muted-foreground" />
            : <Activity className="h-4 w-4 text-muted-foreground" />}
        </div>
        <p className="text-[12.5px] font-medium">{copy.title}</p>
        <p className="mt-1 text-[11px] text-muted-foreground">{copy.sub}</p>
      </section>
    );
  }

  return (
    <section>
      {buckets.map((g) => (
        <div key={g.bucket}>
          <div className="flex items-center gap-2 px-1 pt-5 pb-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">
              {bucketLabels[g.bucket]}
            </span>
            <span className="font-mono text-[10px] tabular-nums text-muted-foreground/50">{g.items.length}</span>
            <span className="h-px flex-1 bg-border/50" aria-hidden />
          </div>
          <div className="space-y-px">
            {g.items.map((a) => (
              <Row
                key={a.id}
                a={a}
                isRead={isRead(a.id, a.at)}
                onMarkRead={onMarkRead}
                onMarkUnread={onMarkUnread}
                onOpen={onOpen}
              />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
