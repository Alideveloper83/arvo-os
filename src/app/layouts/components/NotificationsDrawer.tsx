import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Bell, AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/shared/ui/sheet";
import { Button } from "@/shared/ui/button";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { initialNotifications, type NotificationSeverity } from "@/domains/notifications";

const severityStyles: Record<NotificationSeverity, { dot: string; text: string; bg: string; Icon: typeof Bell }> = {
  critical: { dot: "bg-destructive", text: "text-destructive", bg: "bg-destructive/10", Icon: AlertCircle },
  important: { dot: "bg-warning", text: "text-warning", bg: "bg-warning/10", Icon: AlertTriangle },
  info: { dot: "bg-primary", text: "text-primary", bg: "bg-primary/10", Icon: Info },
  success: { dot: "bg-success", text: "text-success", bg: "bg-success/10", Icon: CheckCircle2 },
};

export function NotificationsDrawer() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(initialNotifications);
  const [filter, setFilter] = useState<"all" | "unread" | "project" | "deploy" | "task" | "ai" | "system">("all");
  const unread = items.filter((i) => !i.read).length;
  const shown = useMemo(() => {
    if (filter === "all") return items;
    if (filter === "unread") return items.filter((i) => !i.read);
    return items.filter((i) => i.kind === filter);
  }, [items, filter]);

  const tabs: { id: typeof filter; label: string }[] = [
    { id: "all", label: "All" }, { id: "unread", label: `Unread${unread ? ` · ${unread}` : ""}` },
    { id: "project", label: "Projects" }, { id: "deploy", label: "Deploys" },
    { id: "task", label: "Tasks" }, { id: "ai", label: "AI" }, { id: "system", label: "System" },
  ];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-8 w-8" aria-label="Notifications">
          <Bell className="h-3.5 w-3.5" />
          {unread > 0 && <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-primary" />}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="px-5 pt-4 pb-3 pr-14 border-b border-border space-y-3">
          <div className="flex items-center gap-2">
            <SheetTitle className="text-sm">Notifications</SheetTitle>
            {unread > 0 && (
              <span className="grid h-4 min-w-4 place-items-center rounded-full bg-primary/15 px-1 text-[10px] font-mono text-primary tabular-nums">
                {unread}
              </span>
            )}
          </div>
          <div className="flex gap-1 overflow-x-auto -mx-1 px-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={`shrink-0 text-[11px] px-2 py-1 rounded transition-colors ${filter === t.id ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </SheetHeader>
        <ScrollArea className="flex-1">
          {shown.length === 0 ? (
            <div className="p-10 text-center">
              <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-muted mb-3">
                <Bell className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="text-xs font-medium">You're all caught up</p>
              <p className="text-[11px] text-muted-foreground mt-1">New notifications will appear here.</p>
            </div>
          ) : (
            <div>
              {(["today", "yesterday", "earlier"] as const).map((bucket) => {
                const group = shown.filter((n) => (n.bucket ?? "today") === bucket);
                if (group.length === 0) return null;
                const label = bucket === "today" ? "Today" : bucket === "yesterday" ? "Yesterday" : "Earlier";
                return (
                  <div key={bucket}>
                    <div className="sticky top-0 z-10 flex items-center gap-2 bg-background/95 backdrop-blur-sm px-5 py-1.5 border-b border-border/60">
                      <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">{label}</span>
                      <span className="text-[10px] font-mono text-muted-foreground/60 tabular-nums">{group.length}</span>
                    </div>
                    <div className="divide-y divide-border/60">
                      {group.map((n) => {
                        const sev = severityStyles[n.severity];
                        const SevIcon = sev.Icon;
                        return (
                          <div key={n.id} className={`group relative flex gap-3 px-5 py-3 hover:bg-accent/30 transition-colors ${!n.read ? "bg-primary/[0.04]" : ""}`}>
                            <span className={`absolute left-0 top-0 bottom-0 w-0.5 ${!n.read ? sev.dot : "bg-transparent"}`} aria-hidden />
                            {n.actor ? (
                              <Avatar className="h-8 w-8 shrink-0 mt-0.5">
                                <AvatarFallback className="text-[10px] bg-muted">{n.actor.initials}</AvatarFallback>
                              </Avatar>
                            ) : (
                              <div className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${sev.bg}`}>
                                <SevIcon className={`h-3.5 w-3.5 ${sev.text}`} />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-3">
                                <p className={`truncate text-xs leading-tight ${!n.read ? "font-semibold text-foreground" : "font-medium text-foreground/90"}`}>{n.title}</p>
                                <span className="text-[10px] text-muted-foreground font-mono shrink-0 tabular-nums mt-0.5">{n.time}</span>
                              </div>
                              <p className="mt-1 text-[11px] text-muted-foreground leading-snug line-clamp-2">{n.description}</p>
                              <div className="mt-1.5 flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                {!n.read && (
                                  <button onClick={() => setItems(items.map(i => i.id === n.id ? { ...i, read: true } : i))} className="text-[10.5px] text-primary hover:underline">Mark read</button>
                                )}
                                <button onClick={() => setItems(items.filter(i => i.id !== n.id))} className="text-[10.5px] text-muted-foreground hover:text-destructive">Remove</button>
                              </div>
                            </div>
                            {!n.read && <span className="absolute right-4 top-4 h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
        <div className="border-t border-border px-3 py-2 flex items-center justify-between gap-2 shrink-0">
          <Button size="sm" variant="ghost" className="h-7 text-[11px] px-2" onClick={() => setItems(items.map(i => ({ ...i, read: true })))} disabled={!unread}>Mark all read</Button>
          <div className="flex items-center gap-1">
            <Link to="/inbox" onClick={() => setOpen(false)} className="text-[11px] px-2 py-1 text-primary hover:underline underline-offset-2">View all in Inbox</Link>
            <Button size="sm" variant="ghost" className="h-7 text-[11px] px-2 text-destructive hover:text-destructive" onClick={() => { setItems([]); toast("Cleared all"); }} disabled={!items.length}>Clear all</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
