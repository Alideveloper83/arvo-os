import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { auth } from "@/infrastructure/auth";
import { initialProjects } from "@/domains/projects";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { initialActivity, initialFocus, workspaceInsights } from "../data/home.mock";
import { bucketLabels } from "../data/home.ui";
import type { ActivityBucket } from "../types/home.types";

/** All state, derived data and handlers for the Home dashboard. */
export function useHomeState() {
  const navigate = useNavigate();
  const user = auth.get();
  const name = user?.name?.split(" ")[0] || "Alex";

  const [prompt, setPrompt] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const [today, setToday] = useState("");
  const [insightIdx, setInsightIdx] = useState(0);
  const [reviewed, setReviewed] = usePersistedState<string[]>("arvo:home:reviewed", []);
  const [focusDone, setFocusDone] = usePersistedState<string[]>("arvo:home:focus-done", ["f1"]);
  const taRef = useRef<HTMLTextAreaElement>(null);

  // Client-only date string (avoids SSR/client locale hydration mismatch)
  useEffect(() => {
    setToday(new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }));
  }, []);

  // Rotate greeting insight
  useEffect(() => {
    const t = setInterval(() => setInsightIdx((i) => (i + 1) % workspaceInsights.length), 5000);
    return () => clearInterval(t);
  }, []);

  // Auto-grow textarea
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  }, [prompt]);

  const pinned = initialProjects.filter((p) => p.pinned && !p.archived);
  const recent = initialProjects.filter((p) => !p.archived);
  const continueWorking = (pinned.length ? pinned : recent).slice(0, 4);
  const recentlyOpened = useMemo(
    () => [...recent].sort((a, b) => (a.lastOpened > b.lastOpened ? 1 : -1)).slice(0, 8),
    [recent],
  );

  const insight = workspaceInsights[insightIdx];
  const focusCompleted = initialFocus.filter((f) => focusDone.includes(f.id)).length;

  const submit = () => {
    if (!prompt.trim()) return;
    toast.success("Conversation started");
    navigate({ to: "/workspace" });
  };

  const refresh = () => {
    setRefreshing(true);
    setTimeout(() => { setRefreshing(false); toast("Activity refreshed"); }, 500);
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

  const toggleFocus = (id: string) =>
    setFocusDone((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleReviewed = (id: string) => {
    const isReviewed = reviewed.includes(id);
    setReviewed((prev) => (isReviewed ? prev.filter((x) => x !== id) : [...prev, id]));
    if (!isReviewed) toast.success("Marked as reviewed");
  };

  const timelineBuckets = useMemo(() => {
    const order: ActivityBucket[] = ["today", "yesterday", "week", "older"];
    return order
      .map((b) => ({ key: b, label: bucketLabels[b], items: initialActivity.filter((a) => (a.bucket ?? "today") === b) }))
      .filter((g) => g.items.length > 0);
  }, []);

  return {
    name, today, insight, prompt, setPrompt, files, removeFile, dragging, setDragging,
    onDrop, submit, applyQuickAction, refresh, refreshing, taRef,
    continueWorking, recentlyOpened,
    focusDone, focusCompleted, toggleFocus,
    reviewed, toggleReviewed,
    timelineBuckets, navigate,
  };
}
