import { CheckCheck } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { useInboxProjects } from "@/app/read-models";
import { useInboxState } from "../hooks/useInboxState";
import { InboxContent } from "./InboxContent";
import { InboxFilters } from "./InboxFilters";

export function InboxScreen() {
  const inbox = useInboxState();
  const projects = useInboxProjects();
  const counts = {
    all: inbox.buckets.reduce((total, group) => total + group.items.length, 0),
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
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </Button>
        }
      />
      <InboxFilters
        q={inbox.q}
        tab={inbox.tab}
        domain={inbox.domain}
        projectId={inbox.projectId}
        counts={counts}
        availableDomains={inbox.availableDomains}
        projects={projects}
        onQueryChange={inbox.setQ}
        onTabChange={inbox.setTab}
        onDomainChange={inbox.setDomain}
        onProjectChange={inbox.setProjectId}
      />
      <InboxContent
        tab={inbox.tab}
        attention={inbox.attention}
        buckets={inbox.buckets}
        isEmptyReason={isEmptyReason}
        isRead={inbox.isRead}
        onOpenAttention={inbox.openAttention}
        onMarkRead={inbox.markRead}
        onMarkUnread={inbox.markUnread}
        onOpenEvent={inbox.openEvent}
      />
    </div>
  );
}
