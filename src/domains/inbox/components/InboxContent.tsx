import { Inbox as InboxIcon } from "lucide-react";
import type { ActivityDomain } from "@/app/read-models";
import { ActivityFeed } from "./ActivityFeed";
import { AttentionLedger } from "./AttentionLedger";

export function InboxContent({
  tab,
  attention,
  buckets,
  isEmptyReason,
  isRead,
  onOpenAttention,
  onMarkRead,
  onMarkUnread,
  onOpenEvent,
}: {
  tab: "all" | "unread" | "attention";
  attention: Parameters<typeof AttentionLedger>[0]["items"];
  buckets: Parameters<typeof ActivityFeed>[0]["buckets"];
  isEmptyReason: "search" | "unread" | "filters" | "none";
  isRead: (id: string, at: string) => boolean;
  onOpenAttention: (item: (typeof attention)[number]) => void;
  onMarkRead: (id: string) => void;
  onMarkUnread: (id: string) => void;
  onOpenEvent: (item: (typeof buckets)[number]["items"][number]) => void;
}) {
  const showAttention = tab === "all" || tab === "attention";
  const showFeed = tab !== "attention";
  return (
    <div className="mx-auto w-full max-w-[920px] space-y-2 p-4 sm:p-6">
      {showAttention && (
        <AttentionLedger
          items={attention}
          onOpen={onOpenAttention}
          compactEmpty={tab === "attention"}
        />
      )}
      {showAttention && showFeed && attention.length > 0 && buckets.length > 0 && (
        <div className="flex items-center gap-2 px-1 pb-1 pt-4">
          <InboxIcon className="h-3 w-3 text-muted-foreground/60" />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground/50">
            Activity feed
          </span>
          <span className="h-px flex-1 bg-border/50" aria-hidden />
        </div>
      )}
      {showFeed && (
        <ActivityFeed
          buckets={buckets}
          isEmptyReason={isEmptyReason}
          isRead={isRead}
          onMarkRead={onMarkRead}
          onMarkUnread={onMarkUnread}
          onOpen={onOpenEvent}
        />
      )}
    </div>
  );
}
