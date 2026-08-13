import { Bell } from "lucide-react";
import { ScrollArea } from "@/shared/ui/scroll-area";
import type { Notification } from "../types/notification.types";
import { NotificationRow } from "./NotificationRow";

export function NotificationGroup({ shown, onOpen }: { shown: Notification[]; onOpen: (n: Notification) => void }) {
  if (shown.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-12 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted mb-3">
          <Bell className="h-5 w-5 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium">You're all caught up</p>
        <p className="text-xs text-muted-foreground mt-1">New notifications will appear here.</p>
      </div>
    );
  }
  return (
    <ScrollArea>
      <div className="divide-y divide-border rounded-xl border border-border bg-card">
        {shown.map((n) => (
          <NotificationRow key={n.id} n={n} onOpen={onOpen} />
        ))}
      </div>
    </ScrollArea>
  );
}
