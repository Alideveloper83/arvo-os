import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Bell, Search, CheckCheck, Trash2, AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { initialNotifications, type Notification, type NotificationSeverity } from "@/domains/notifications";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/notifications")({
  head: () => ({ meta: [{ title: "Notifications — Arvo" }] }),
  component: NotificationsPage,
});

const severityStyles: Record<NotificationSeverity, { bg: string; text: string; Icon: typeof Bell }> = {
  critical: { bg: "bg-destructive/10", text: "text-destructive", Icon: AlertCircle },
  important: { bg: "bg-warning/10", text: "text-warning", Icon: AlertTriangle },
  info: { bg: "bg-primary/10", text: "text-primary", Icon: Info },
  success: { bg: "bg-success/10", text: "text-success", Icon: CheckCircle2 },
};

function NotificationsPage() {
  const [items, setItems] = usePersistedState<Notification[]>("arvo:notifications", initialNotifications);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | Notification["kind"]>("all");
  const navigate = useNavigate();

  const shown = useMemo(() => {
    return items.filter((n) => {
      const matchesQ = !q || (n.title + " " + n.description).toLowerCase().includes(q.toLowerCase());
      const matchesF = filter === "all" ? true : filter === "unread" ? !n.read : n.kind === filter;
      return matchesQ && matchesF;
    });
  }, [items, q, filter]);

  const unread = items.filter((i) => !i.read).length;

  const filters: { id: typeof filter; label: string }[] = [
    { id: "all", label: "All" }, { id: "unread", label: `Unread · ${unread}` },
    { id: "ai", label: "AI" }, { id: "deploy", label: "Deploys" }, { id: "task", label: "Tasks" },
    { id: "project", label: "Projects" }, { id: "system", label: "System" },
  ];

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Notifications"
        description="Everything Arvo has done since you were away."
        actions={
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" disabled={!unread}
              onClick={() => { setItems(items.map(i => ({ ...i, read: true }))); toast.success("All caught up"); }}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </Button>
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-destructive hover:text-destructive"
              disabled={!items.length}
              onClick={() => { setItems([]); toast("Cleared all"); }}>
              <Trash2 className="h-3.5 w-3.5" /> Clear all
            </Button>
          </div>
        }
      />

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

      <div className="mx-auto w-full max-w-[1200px] p-4 sm:p-6">
        {shown.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted mb-3">
              <Bell className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">You're all caught up</p>
            <p className="text-xs text-muted-foreground mt-1">New notifications will appear here.</p>
          </div>
        ) : (
          <ScrollArea>
            <div className="divide-y divide-border rounded-xl border border-border bg-card">
              {shown.map((n) => {
                const sev = severityStyles[n.severity];
                const SevIcon = sev.Icon;
                return (
                  <button
                    key={n.id}
                    onClick={() => {
                      setItems(items.map(i => i.id === n.id ? { ...i, read: true } : i));
                      const path = n.kind === "deploy" || n.kind === "project" ? "/projects"
                        : n.kind === "ai" ? "/workspace"
                        : n.kind === "task" ? "/builder"
                        : "/settings";
                      navigate({ to: path });
                    }}
                    className={`group w-full flex gap-3 px-5 py-3 hover:bg-accent/30 text-left transition-colors ${!n.read ? "bg-primary/[0.04]" : ""}`}>
                    <div className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${sev.bg}`}>
                      <SevIcon className={`h-3.5 w-3.5 ${sev.text}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className={`truncate text-xs leading-tight ${!n.read ? "font-semibold" : "font-medium text-foreground/90"}`}>{n.title}</p>
                        <span className="text-[10px] text-muted-foreground font-mono shrink-0 tabular-nums mt-0.5">{n.time}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground leading-snug">{n.description}</p>
                    </div>
                    {!n.read && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        )}
        <div className="mt-6 text-[11px] text-muted-foreground text-center">
          <Link to="/settings" className="hover:text-foreground underline underline-offset-2">Notification preferences</Link>
        </div>
      </div>
    </div>
  );
}
