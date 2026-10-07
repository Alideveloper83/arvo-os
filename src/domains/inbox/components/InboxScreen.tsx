import { CheckCheck, Inbox as InboxIcon, Search } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { useInboxProjects } from "@/app/read-models";
import type { ActivityDomain } from "@/app/read-models";
import { domainLabels } from "../data/inbox.ui";
import { useInboxState } from "../hooks/useInboxState";
import { ActivityFeed } from "./ActivityFeed";
import { AttentionLedger } from "./AttentionLedger";

const TABS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "attention", label: "Needs attention" },
] as const;

export function InboxScreen() {
  const inbox = useInboxState();
  const projects = useInboxProjects();

  const counts: Record<(typeof TABS)[number]["id"], number> = {
    all: inbox.buckets.reduce((n, g) => n + g.items.length, 0),
    unread: inbox.unreadCount,
    attention: inbox.attention.length,
  };

  const isEmptyReason =
    inbox.buckets.length > 0
      ? "none"
      : inbox.q.trim()
        ? "search"
        : inbox.tab === "unread"
          ? "unread"
          : inbox.domain !== "all" || inbox.projectId !== "all"
            ? "filters"
            : "none";

  const showAttention = inbox.tab === "all" || inbox.tab === "attention";
  const showFeed = inbox.tab !== "attention";

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Inbox"
        description="Everything happening across ArVO."
        actions={
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            disabled={inbox.unreadCount === 0}
            onClick={inbox.markAllRead}
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </Button>
        }
      />

      <div className="border-b border-border px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex w-full max-w-[920px] flex-wrap items-center gap-x-2 gap-y-2">
          <div className="relative min-w-0 grow basis-44 sm:max-w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={inbox.q}
              onChange={(e) => inbox.setQ(e.target.value)}
              placeholder="Search activity…"
              aria-label="Search activity"
              className="h-7 w-full rounded-md border border-border bg-card pl-8 pr-2 text-[11.5px] placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            />
          </div>

          <div className="flex items-center gap-1" role="tablist" aria-label="Inbox filters">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={inbox.tab === t.id}
                onClick={() => inbox.setTab(t.id)}
                className={`shrink-0 rounded-md px-2 py-1 text-[11px] transition-colors ${
                  inbox.tab === t.id
                    ? "bg-accent font-medium text-foreground"
                    : "text-muted-foreground hover:bg-accent/50"
                }`}
              >
                {t.label}
                {counts[t.id] > 0 && (
                  <span className="ml-1 font-mono text-[10px] tabular-nums opacity-60">{counts[t.id]}</span>
                )}
              </button>
            ))}
          </div>

          <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />

          <div className="flex flex-wrap items-center gap-1">
            <button
              onClick={() => inbox.setDomain("all")}
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] transition-colors ${
                inbox.domain === "all"
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:bg-accent/50"
              }`}
            >
              All domains
            </button>
            {inbox.availableDomains.map((d) => (
              <button
                key={d}
                onClick={() => inbox.setDomain(inbox.domain === d ? "all" : (d as ActivityDomain))}
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] transition-colors ${
                  inbox.domain === d
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-accent/50"
                }`}
              >
                {domainLabels[d]}
              </button>
            ))}
          </div>

          <select
            value={inbox.projectId}
            onChange={(e) => inbox.setProjectId(e.target.value)}
            aria-label="Filter by project"
            className="ml-auto h-7 shrink-0 rounded-md border border-border bg-card px-2 text-[11px] text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <option value="all">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[920px] space-y-2 p-4 sm:p-6">
        {showAttention && (
          <AttentionLedger items={inbox.attention} onOpen={inbox.openAttention} compactEmpty={inbox.tab === "attention"} />
        )}
        {showAttention && showFeed && inbox.attention.length > 0 && inbox.buckets.length > 0 && (
          <div className="flex items-center gap-2 px-1 pt-4 pb-1">
            <InboxIcon className="h-3 w-3 text-muted-foreground/60" />
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground/50">
              Activity feed
            </span>
            <span className="h-px flex-1 bg-border/50" aria-hidden />
          </div>
        )}
        {showFeed && (
          <ActivityFeed
            buckets={inbox.buckets}
            isEmptyReason={isEmptyReason}
            isRead={inbox.isRead}
            onMarkRead={inbox.markRead}
            onMarkUnread={inbox.markUnread}
            onOpen={inbox.openEvent}
          />
        )}
      </div>
    </div>
  );
}
