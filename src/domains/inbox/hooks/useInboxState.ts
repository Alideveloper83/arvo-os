import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  bucketActivity,
  useInboxAttention,
  useInboxReadState,
  useSystemActivity,
} from "@/app/read-models";
import type { ActivityDomain, ActivityItem, AttentionItem } from "@/app/read-models";

export type InboxTab = "all" | "unread" | "attention";

const DOMAIN_ORDER: ActivityDomain[] = ["task", "knowledge", "memory", "agent", "project"];

/** `""` is the project Overview — it is the `/projects/$id` route, not a section. */
const domainSection: Record<ActivityDomain, "tasks" | "knowledge" | "memory" | "agents" | ""> = {
  task: "tasks",
  knowledge: "knowledge",
  memory: "memory",
  agent: "agents",
  project: "",
};

const globalRoute: Record<ActivityDomain, "/tasks" | "/knowledge" | "/memory" | "/agents" | "/projects"> = {
  task: "/tasks",
  knowledge: "/knowledge",
  memory: "/memory",
  agent: "/agents",
  project: "/projects",
};

export function useInboxState() {
  const navigate = useNavigate();
  const feed = useSystemActivity();
  const attention = useInboxAttention();
  const { isRead, markRead, markUnread, markAllRead } = useInboxReadState();

  const [q, setQ] = useState("");
  const [tab, setTab] = useState<InboxTab>("all");
  const [domain, setDomain] = useState<"all" | ActivityDomain>("all");
  const [projectId, setProjectId] = useState("all");

  const unreadCount = useMemo(
    () => feed.filter((a) => !isRead(a.id, a.at)).length,
    [feed, isRead],
  );

  // Only offer domain chips the derived feed actually emits — no fake filters.
  const availableDomains = useMemo(() => {
    const present = new Set(feed.map((a) => a.domain));
    return DOMAIN_ORDER.filter((d) => present.has(d));
  }, [feed]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return feed.filter((a) => {
      if (domain !== "all" && a.domain !== domain) return false;
      if (projectId !== "all" && a.projectId !== projectId) return false;
      if (tab === "unread" && isRead(a.id, a.at)) return false;
      if (needle) {
        const hay = `${a.text} ${a.target} ${a.agent ?? ""} ${a.projectName ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [feed, q, domain, projectId, tab, isRead]);

  const buckets = useMemo(() => bucketActivity(filtered), [filtered]);

  const openAttention = (item: AttentionItem) => {
    if (item.target.kind === "project-section") {
      navigate({ to: "/projects/$id/$section", params: { id: item.target.projectId, section: item.target.section } });
    } else {
      navigate({ to: item.target.path });
    }
  };

  const openEvent = (a: ActivityItem) => {
    markRead(a.id);
    if (a.projectId && a.domain !== "agent") {
      const section = domainSection[a.domain];
      if (section) navigate({ to: "/projects/$id/$section", params: { id: a.projectId, section } });
      else navigate({ to: "/projects/$id", params: { id: a.projectId } });
      return;
    }
    if (a.domain === "agent") {
      navigate({ to: "/agents" });
      return;
    }
    navigate({ to: globalRoute[a.domain] });
  };

  return {
    q, setQ, tab, setTab, domain, setDomain, projectId, setProjectId,
    attention, buckets, unreadCount, availableDomains,
    isRead, markRead, markUnread, markAllRead,
    openAttention, openEvent,
  };
}
