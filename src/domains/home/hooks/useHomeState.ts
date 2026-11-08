import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { readJSON, storageKeys } from "@/infrastructure/persistence";
import { useIdentity } from "@/shared/hooks/use-identity";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import {
  conversationWorkPath,
  deriveTitle,
  suggestProject,
  useAssignableProjects,
  useHomeComposition,
  useProjectSnapshots,
} from "@/app/read-models";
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
 *
 * The composer's project scope is Home's own decision to make and is
 * deliberately not persisted: it lives in this component for as long as the
 * draft does, and the chat it creates is the first place the choice is written
 * down. Projects supplies the matching rule through the read model; which
 * project a prompt suggests, and whether the user accepts it, is settled here.
 */
export function useHomeState() {
  const navigate = useNavigate();
  const { name: fullName } = useIdentity();
  const name = fullName.split(" ")[0] || "Alex";

  const [prompt, setPrompt] = useState("");
  const [today, setToday] = useState("");
  const [insightIdx, setInsightIdx] = useState(0);
  const [reviewed, setReviewed] = usePersistedState<string[]>(storageKeys.home.reviewed, []);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const home = useHomeComposition();
  const snapshots = useProjectSnapshots();
  const assignable = useAssignableProjects();
  const w = home.workload;

  // Composer scope: the one source of truth for which project the next chat is
  // filed under. The matcher only *offers* — a suggestion is derived from the
  // prompt on every keystroke and is never stored, so nothing outlives this
  // composer session. As soon as the user touches the control, `picked` owns the
  // scope and no automatic result may displace it; clearing is a pick with no
  // project, which is why it sticks instead of bouncing back to the suggestion.
  const suggestionId = useMemo(() => suggestProject(prompt, assignable), [prompt, assignable]);
  const [picked, setPicked] = useState<{ projectId?: string } | null>(null);
  const scopeProjectId = picked ? picked.projectId : suggestionId;
  const scopeSuggested = picked === null && !!suggestionId;
  const selectScope = (projectId?: string) => setPicked({ projectId });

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
    // The scope decided in this composer is written into the chat *as it is
    // created* — not applied afterwards, so a routed chat is never briefly
    // Unassigned and a refused write cannot leave the two disagreeing. The
    // denormalised name travels with the id because the global rail labels a
    // chat from the pair, and the id alone would not survive a rename.
    const project = assignable.find((p) => p.id === scopeProjectId);
    // Real handoff: the prompt becomes a persisted user message in a new chat and
    // the Workspace thread takes it from here — nothing is left on this screen.
    const created = createConversation({
      title: deriveTitle(text),
      model: readJSON<string | undefined>(storageKeys.settings.defaultModel, undefined),
      projectId: project?.id,
      project: project?.name,
      messages: [
        {
          id: crypto.randomUUID(),
          role: "user",
          content: text,
          createdAt: new Date().toISOString(),
        },
      ],
    });
    if (!created) {
      toast.error("Couldn't save — browser storage is full or blocked.");
      return;
    }
    stagePromptHandoff({ conversationId: created.id, text });
    toast.success("Conversation started");
    // A scoped chat opens in its own project's Workspace, so the thread it lands
    // in already holds that project's context and no other.
    navigate({ to: conversationWorkPath(created), hash: created.id });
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
    submit,
    applyQuickAction,
    taRef,
    scopeProjects: assignable,
    scopeProjectId,
    scopeSuggested,
    selectScope,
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
