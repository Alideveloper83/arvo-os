import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/shared/ui/sheet";
import { Button } from "@/shared/ui/button";
import { ClearNotificationsDialog } from "@/domains/notifications/components/ClearNotificationsDialog";
import { useNotificationsData, type NotificationFilter } from "@/domains/notifications";
import { NotificationDrawerList } from "./NotificationDrawerList";

export function NotificationsDrawer() {
  const [open, setOpen] = useState(false);
  const { items, unread, markRead, remove, markAllRead, clearAll, openNotification } =
    useNotificationsData();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const shown = useMemo(
    () =>
      filter === "all"
        ? items
        : filter === "unread"
          ? items.filter((item) => !item.read)
          : items.filter((item) => item.kind === filter),
    [items, filter],
  );
  const tabs: { id: NotificationFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "unread", label: `Unread${unread ? ` · ${unread}` : ""}` },
    { id: "project", label: "Projects" },
    { id: "deploy", label: "Deploys" },
    { id: "task", label: "Tasks" },
    { id: "ai", label: "AI" },
    { id: "system", label: "System" },
  ];
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-8 w-8" aria-label="Notifications">
          <Bell className="h-3.5 w-3.5" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] font-medium tabular-nums text-primary-foreground">
              {unread}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="flex w-full flex-col p-0 sm:max-w-md">
        <SheetHeader className="space-y-3 border-b border-border px-5 pb-3 pr-14 pt-4">
          <div className="flex items-center gap-2">
            <SheetTitle className="text-sm">Notifications</SheetTitle>
            {unread > 0 && (
              <span className="grid h-4 min-w-4 place-items-center rounded-full bg-primary/15 px-1 font-mono text-[10px] tabular-nums text-primary">
                {unread}
              </span>
            )}
          </div>
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`shrink-0 rounded px-2 py-1 text-[11px] transition-colors ${filter === tab.id ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </SheetHeader>
        <NotificationDrawerList
          items={shown}
          onOpen={(item) => {
            openNotification(item);
            setOpen(false);
          }}
          onMarkRead={markRead}
          onRemove={remove}
        />
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-3 py-2">
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-[11px]"
            onClick={markAllRead}
            disabled={!unread}
          >
            Mark all read
          </Button>
          <div className="flex items-center gap-1">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="px-2 py-1 text-[11px] text-primary underline-offset-2 hover:underline"
            >
              View all notifications
            </Link>
            <ClearNotificationsDialog
              count={items.length}
              onClear={clearAll}
              trigger={
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-[11px] text-destructive hover:text-destructive"
                  disabled={!items.length}
                >
                  Clear all
                </Button>
              }
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
