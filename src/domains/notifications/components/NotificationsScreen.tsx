import { Link } from "@tanstack/react-router";
import { CheckCheck, Trash2 } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { useNotifications } from "../hooks/useNotifications";
import { NotificationFilters } from "./NotificationFilters";
import { NotificationGroup } from "./NotificationGroup";
import { ClearNotificationsDialog } from "./ClearNotificationsDialog";

export function NotificationsScreen() {
  const {
    q,
    setQ,
    filter,
    setFilter,
    shown,
    unread,
    items,
    markAllRead,
    clearAll,
    openNotification,
  } = useNotifications();

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Notifications"
        description="Local task completions only. Autonomous AI and deployment runs are unavailable."
        actions={
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              disabled={!unread}
              onClick={markAllRead}
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </Button>
            <ClearNotificationsDialog
              count={items.length}
              onClear={clearAll}
              trigger={
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1.5 text-xs text-destructive hover:text-destructive"
                  disabled={!items.length}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear all
                </Button>
              }
            />
          </div>
        }
      />

      <NotificationFilters
        q={q}
        setQ={setQ}
        filter={filter}
        setFilter={setFilter}
        unread={unread}
      />

      <div className="mx-auto w-full max-w-[1200px] p-4 sm:p-6">
        <NotificationGroup shown={shown} onOpen={openNotification} />
        <div className="mt-6 flex items-center justify-center gap-4 text-[11px] text-muted-foreground">
          <Link to="/inbox" className="hover:text-foreground underline underline-offset-2">
            Current record activity in Inbox
          </Link>
          <Link to="/settings" className="hover:text-foreground underline underline-offset-2">
            Notification preferences
          </Link>
        </div>
      </div>
    </div>
  );
}
