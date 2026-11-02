import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { readJSON, storageKeys } from "@/infrastructure/persistence";
import { useIdentity } from "@/shared/hooks/use-identity";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { useHomeComposition, useProjectSnapshots } from "@/app/read-models";
import { createConversation, stagePromptHandoff } from "@/domains/workspace";
import type { InsightItem } from "../types/home.types";

/**
 * All state, derived data and handlers for the Home dashboard.
 *
 * Home owns no dataset: every widget below comes from the composition read
 * models over the persisted Task/Agents/Knowledge/Memory stores. The only
 * Home-owned persisted state is the "reviewed" mark on agent events. The
 * composer writes into the Workspace conversation store (a real new chat) and
 * hands the reply over to the Workspace thread.
 */
export function useHomeState() {
  const navigate = useNavigate();
  const { name: fullName } = useIdentity();
  const name = fullName.split(" ")[0] || "Alex";

  const [prompt, setPrompt] = useState("");
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const [today, setToday] = useState("");
  const [insightIdx, setInsightIdx] = useState(0);
  const [reviewed, setReviewed] = usePersistedState<string[]>(storageKeys.home.reviewed, []);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const home = useHomeComposition();
  const snapshots = useProjectSnapshots();
  const w = home.workload;

  // Client-only date string (avoids SSR/client locale hydration mismatch)
  useEffect(() => {
    setToday(
      new Date().toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
    );
  }, []);

  const insights = useMemo<InsightItem[]>(() => {
    const list: InsightItem[] = [];
    if (w.openTasks > 0)
      list.push({ id: "open", text: `You have ${w.openTasks} unfinished task${w.openTasks > 1 ? "s" : ""}`, tone: w.openTasks > 6 ? "warn" : "info", path: "/tasks" });
    if (w.agentsTotal > 0)
      list.push({ id: "agents", text: `${w.activeAgents} of ${w.agentsTotal} agents are active`, tone: "info", path: "/agents" });
    if (w.memoriesNeedsReview > 0)
      list.push({ id: "memory", text: `${w.memoriesNeedsReview} memor${w.memoriesNeedsReview > 1 ? "ies" : "y"} await your confirmation`, tone: "warn", path: "/projects" });
    if (w.knowledgeAddedThisWeek > 0)
      list.push({ id: "knowledge", text: `${w.knowledgeAddedThisWeek} knowledge items added this week`, tone: "success", path: "/knowledge" });
    if (!list.length) list.push({ id: "clear", text: "Everything is up to date", tone: "success", path: "/projects" });
    return list;
  }, [w]);

  // Rotate greeting insight
  useEffect(() => {
    const t = setInterval(() => setInsightIdx((i) => (i + 1) % insights.length), 5000);
    return () => clearInterval(t);
  }, [insights.length]);

  const statusChips = useMemo<InsightItem[]>(() => {
    const chips: InsightItem[] = [];
    if (w.inProgress > 0) chips.push({ id: "wip", text: `${w.inProgress} task${w.inProgress > 1 ? "s" : ""} in progress`, tone: "info", path: "/tasks" });
    if (w.inReview > 0) chips.push({ id: "review", text: `${w.inReview} waiting in Review`, tone: "warn", path: "/tasks" });
    if (w.memoriesNeedsReview > 0) chips.push({ id: "mem", text: `${w.memoriesNeedsReview} memories to confirm`, tone: "warn", path: "/projects" });
    if (w.idleAgents > 0) chips.push({ id: "idle", text: `${w.idleAgents} idle agents ready to assign`, tone: "info", path: "/agents" });
    if (!chips.length) chips.push({ id: "clear", text: "All clear — no pending work", tone: "success", path: "/projects" });
    return chips;
  }, [w]);

  const insight = insights[insightIdx % insights.length];

  const agentsSummary = w.agentsTotal > 0 ? `${w.activeAgents} of ${w.agentsTotal} agents active` : "No agents assigned yet";

  // Auto-grow textarea
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  }, [prompt]);

  const continueWorking = useMemo(() => {
    const live = snapshots.filter((s) => !s.project.archived);
    const pinned = live.filter((s) => s.project.pinned);
    return (pinned.length ? pinned : live).slice(0, 4);
  }, [snapshots]);

  const recentlyOpened = useMemo(
    () =>
      [...snapshots]
        .filter((s) => !s.project.archived)
        .sort((a, b) => (a.project.lastOpened > b.project.lastOpened ? 1 : -1))
        .slice(0, 8),
    [snapshots],
  );

  // Home previews the newest events; the full feed with read-state lives at /inbox.
  const recentActivity = useMemo(() => home.activity.slice(0, 4), [home.activity]);

  const submit = () => {
    const text = prompt.trim();
    if (!text) return;
    // Real handoff: the prompt becomes a persisted user message in a new chat and
    // the Workspace thread takes it from here — nothing is left on this screen.
    const created = createConversation({
      title: text.length > 48 ? `${text.slice(0, 47).trimEnd()}…` : text,
      model: readJSON(storageKeys.settings.defaultModel, "Claude Sonnet 4"),
      messages: [
        {
          id: crypto.randomUUID(),
          role: "user",
          content: text,
          createdAt: new Date().toISOString(),
          attachments: files.length ? files.map((name) => ({ name, size: "", type: "file" })) : undefined,
        },
      ],
    });
    if (!created) {
      toast.error("Couldn't save — browser storage is full or blocked.");
      return;
    }
    stagePromptHandoff({ conversationId: created.id, text });
    toast.success("Conversation started");
    navigate({ to: "/workspace", hash: created.id });
  };

  const applyQuickAction = (p: string) => {
    setPrompt(p);
    requestAnimationFrame(() => {
      const el = taRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = Array.from(e.dataTransfer.files).map((f) => f.name);
    if (!dropped.length) return;
    setFiles((prev) => [...prev, ...dropped].slice(0, 4));
    toast.success(`${dropped.length} file${dropped.length > 1 ? "s" : ""} attached`);
  };

  const removeFile = (i: number) => setFiles((prev) => prev.filter((_, idx) => idx !== i));

  const toggleReviewed = (id: string) => {
    const isReviewed = reviewed.includes(id);
    setReviewed((prev) => (isReviewed ? prev.filter((x) => x !== id) : [...prev, id]));
    if (!isReviewed) toast.success("Marked as reviewed");
  };

  return {
    name,
    today,
    insight,
    agentsSummary,
    statusChips,
    prompt,
    setPrompt,
    files,
    removeFile,
    dragging,
    setDragging,
    onDrop,
    submit,
    applyQuickAction,
    taRef,
    continueWorking,
    recentlyOpened,
    workload: w,
    focusTasks: home.focusTasks,
    completeFocusTask: home.completeFocusTask,
    agentEvents: home.agentEvents,
    reviewed,
    toggleReviewed,
    recentActivity,
    navigate,
  };
}
