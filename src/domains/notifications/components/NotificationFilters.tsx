import { Search } from "lucide-react";
import { Input } from "@/shared/ui/input";
import type { Notification } from "../types/notification.types";
import type { NotificationFilter } from "../hooks/useNotifications";

export function NotificationFilters({
  q, setQ, filter, setFilter, unread,
}: {
  q: string; setQ: (v: string) => void; filter: NotificationFilter; setFilter: (f: NotificationFilter) => void; unread: number;
}) {
  const filters: { id: NotificationFilter; label: string }[] = [
    { id: "all", label: "All" }, { id: "unread", label: `Unread · ${unread}` },
    { id: "ai", label: "AI" }, { id: "deploy", label: "Deploys" }, { id: "task", label: "Tasks" },
    { id: "project", label: "Projects" }, { id: "system", label: "System" },
  ];
  return (
    <div className="sticky top-12 z-20 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-2.5 flex items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notifications…" className="h-8 pl-8 text-xs" />
        </div>
        <div className="flex gap-0.5 overflow-x-auto ml-1">
          {filters.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)}
              className={`shrink-0 text-[11px] px-2.5 py-1.5 rounded-md transition-colors ${
                filter === f.id ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }`}>{f.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
