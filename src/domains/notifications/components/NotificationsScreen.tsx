import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { useNotifications } from "../hooks/useNotifications";
import { NotificationFilters } from "./NotificationFilters";
import { NotificationGroup } from "./NotificationGroup";
import type { Notification } from "../types/notification.types";

export function NotificationsScreen() {
  const { q, setQ, filter, setFilter, shown, unread, items, markAllRead, clearAll, markRead } = useNotifications();
  const navigate = useNavigate();

  const onOpen = (n: Notification) => {
    markRead(n.id);
    const path = n.kind === "deploy" || n.kind === "project" ? "/projects"
      : n.kind === "ai" ? "/workspace"
      : n.kind === "task" ? "/tasks"
      : "/settings";
    navigate({ to: path });
  };

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Notifications"
        description="Everything Arvo has done since you were away."
        actions={
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" disabled={!unread} onClick={markAllRead}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </Button>
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-destructive hover:text-destructive"
              disabled={!items.length} onClick={clearAll}>
              <Trash2 className="h-3.5 w-3.5" /> Clear all
            </Button>
          </div>
        }
      />

      <NotificationFilters q={q} setQ={setQ} filter={filter} setFilter={setFilter} unread={unread} />

      <div className="mx-auto w-full max-w-[1200px] p-4 sm:p-6">
        <NotificationGroup shown={shown} onOpen={onOpen} />
        <div className="mt-6 flex items-center justify-center gap-4 text-[11px] text-muted-foreground">
          <Link to="/inbox" className="hover:text-foreground underline underline-offset-2">View everything in the Inbox</Link>
          <Link to="/settings" className="hover:text-foreground underline underline-offset-2">Notification preferences</Link>
        </div>
      </div>
    </div>
  );
}
