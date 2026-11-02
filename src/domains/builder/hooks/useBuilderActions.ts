import { toast } from "sonner";
import { stages } from "../data/builder.mock";
import { routeExplanation } from "../utils/router.utils";
import { nowTime } from "../utils/builder.utils";
import type { AgentStatus } from "../types/agent.types";
import type { BuilderState } from "./useBuilderState";

/**
 * Handlers bound to a BuilderState instance. The pipeline, activity feed and
 * tools here are an illustrative demo — ArVO doesn't execute builds yet, so
 * nothing in this file may claim real agent or deployment effects.
 */
export function useBuilderActions(state: BuilderState) {
  const {
    setPaused, setActivityState, setOrchestrating,
    setBusy, prompt, selectedModel, setRouting, setPrompt,
    setStagesState, setActive, recos, setRecos, savedRecos, setSavedRecos,
    toolsState, setToolsState,
  } = state;

  const orchestrate = () => {
    setOrchestrating(true);
    setPaused(false);
    setActivityState((prev) => [{ time: nowTime(), agent: "Orchestrator", text: "Illustrative orchestration run across the demo pipeline", tone: "working" as AgentStatus }, ...prev]);
    toast.success("Demo pipeline started — stage state is illustrative");
    setTimeout(() => setOrchestrating(false), 1600);
  };

  const runQuickAction = (label: string) => {
    setBusy(label);
    setTimeout(() => {
      setBusy(null);
      const now = nowTime();
      if (label === "Deploy") {
        setActivityState((p) => [{ time: now, agent: "DevOps", text: "Demo deployment preview (illustrative)", tone: "completed" as AgentStatus }, ...p]);
        toast("Deployment step is illustrative — ArVO doesn't deploy yet");
      } else if (label === "Snapshot") {
        toast("Snapshot step is illustrative — nothing was saved");
      } else if (label === "Regenerate") {
        toast("Regenerate step is illustrative — artifacts were not rebuilt");
      } else if (label === "Share") {
        toast("Share step is illustrative — no link was created");
      }
    }, 700);
  };

  const routeTask = () => {
    if (!prompt.trim()) { toast.error("Enter a task first"); return; }
    const r = routeExplanation(prompt, selectedModel);
    setRouting(r);
    const now = nowTime();
    setActivityState((p) => [{ time: now, agent: r.model, text: `Demo route preview — no provider called: "${prompt.slice(0, 60)}${prompt.length > 60 ? "…" : ""}"`, tone: "working" as AgentStatus }, ...p]);
    toast(`Demo route preview for ${r.model} — no provider called`);
    setPrompt("");
  };

  const approveDesignBrief = () => {
    setActive("design");
    setStagesState(prev => prev.map(s => s.id === "design" ? { ...s, progress: 100, status: "done" } : s));
    toast.success("Design brief marked done in the demo pipeline");
  };

  const fixQaCoverage = () => {
    toast("QA simulation is illustrative — assign a real QA agent in the Agent Center");
  };

  const acceptReco = (id: string) => {
    const r = recos.find(x => x.id === id);
    setRecos(recos.filter(x => x.id !== id));
    if (r) setActivityState(prev => [{ time: nowTime(), agent: "Orchestrator", text: `Accepted: ${r.text.replace(/\*\*/g, "")}`, tone: "completed" as AgentStatus }, ...prev]);
    toast.success("Recommendation accepted");
  };

  const saveReco = (id: string) => {
    const r = recos.find(x => x.id === id);
    if (r) setSavedRecos([...savedRecos, r]);
    setRecos(recos.filter(x => x.id !== id));
    toast("Saved for later");
  };

  const dismissReco = (id: string) => {
    setRecos(recos.filter(x => x.id !== id));
    toast("Dismissed");
  };

  const toggleTool = (name: string) => {
    const t = toolsState.find(x => x.name === name);
    const connected = t?.status === "connected";
    setToolsState(toolsState.map(x => x.name === name
      ? { ...x, status: connected ? "disconnected" : "connected", meta: `Demo · ${connected ? "disconnected" : "connected"} · no connection opened` }
      : x));
    toast(`Demo: ${name} marked ${connected ? "disconnected" : "connected"} locally — no connection opened`);
  };

  const createBuild = (name: string) => {
    toast.success(`Demo build "${name}" created`);
    setStagesState(stages.map((s, i) => ({ ...s, status: i === 0 ? "active" : "queued", progress: i === 0 ? 5 : 0 })));
    setActive("idea");
  };

  const togglePause = () => {
    setPaused(!state.paused);
    toast(state.paused ? "Demo pipeline resumed" : "Demo pipeline paused");
  };

  return {
    orchestrate, runQuickAction, routeTask, approveDesignBrief, fixQaCoverage,
    acceptReco, saveReco, dismissReco, toggleTool, createBuild, togglePause,
  };
}
