import { Bell } from "lucide-react";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { severityStyles } from "@/domains/notifications";
import type { Notification } from "@/domains/notifications";

export function NotificationDrawerList({
  items,
  onOpen,
  onMarkRead,
  onRemove,
}: {
  items: Notification[];
  onOpen: (item: Notification) => void;
  onMarkRead: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  if (items.length === 0)
    return (
      <ScrollArea className="flex-1">
        <div className="p-10 text-center">
          <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-muted">
            <Bell className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-xs font-medium">You&apos;re all caught up</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            New notifications will appear here.
          </p>
        </div>
      </ScrollArea>
    );
  return (
    <ScrollArea className="flex-1">
      <div>
        {(["today", "yesterday", "earlier"] as const).map((bucket) => {
          const group = items.filter((item) => (item.bucket ?? "today") === bucket);
          if (!group.length) return null;
          const label =
            bucket === "today" ? "Today" : bucket === "yesterday" ? "Yesterday" : "Earlier";
          return (
            <div key={bucket}>
              <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-border/60 bg-background/95 px-5 py-1.5 backdrop-blur-sm">
                <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                  {label}
                </span>
                <span className="font-mono text-[10px] tabular-nums text-muted-foreground/60">
                  {group.length}
                </span>
              </div>
              <div className="divide-y divide-border/60">
                {group.map((item) => {
                  const severity = severityStyles[item.severity];
                  const SeverityIcon = severity.Icon;
                  return (
                    <div
                      key={item.id}
                      className={`group relative flex gap-3 px-5 py-3 transition-colors hover:bg-accent/30 ${!item.read ? "bg-primary/[0.04]" : ""}`}
                    >
                      <span
                        className={`absolute bottom-0 left-0 top-0 w-0.5 ${!item.read ? severity.dot : "bg-transparent"}`}
                        aria-hidden
                      />
                      {item.actor ? (
                        <Avatar className="mt-0.5 h-8 w-8 shrink-0">
                          <AvatarFallback className="bg-muted text-[10px]">
                            {item.actor.initials}
                          </AvatarFallback>
                        </Avatar>
                      ) : (
                        <div
                          className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${severity.bg}`}
                        >
                          <SeverityIcon className={`h-3.5 w-3.5 ${severity.text}`} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <button
                            onClick={() => onOpen(item)}
                            className={`min-w-0 truncate text-left text-xs leading-tight hover:underline ${!item.read ? "font-semibold text-foreground" : "font-medium text-foreground/90"}`}
                          >
                            {item.title}
                          </button>
                          <span className="mt-0.5 shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">
                            {item.time}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                          {item.description}
                        </p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {item.taskCompletion ? "Local activity" : "No corresponding event"}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3">
                          {!item.read && (
                            <button
                              onClick={() => onMarkRead(item.id)}
                              className="text-[10.5px] text-primary hover:underline"
                            >
                              Mark read
                            </button>
                          )}
                          <button
                            onClick={() => onRemove(item.id)}
                            className="text-[10.5px] text-muted-foreground hover:text-destructive"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                      {!item.read && (
                        <span
                          className="absolute right-4 top-4 h-1.5 w-1.5 rounded-full bg-primary"
                          aria-hidden
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}
