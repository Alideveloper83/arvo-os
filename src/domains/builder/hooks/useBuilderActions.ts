import { toast } from "sonner";
import { stages } from "../data/builder-config";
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

  const unavailable = () => toast("Unavailable — no build or agent execution service is connected.");
  const orchestrate = unavailable;

  const runQuickAction = (label: string) => {
    void label; unavailable();
  };

  const routeTask = () => {
    if (!prompt.trim()) { toast.error("Enter a task first"); return; }
    void selectedModel; void setRouting; void setActivityState; void setPrompt; unavailable();
  };

  const approveDesignBrief = () => {
    void setActive; void setStagesState; unavailable();
  };

  const fixQaCoverage = () => {
    unavailable();
  };

  const acceptReco = (id: string) => {
    void id; void recos; void setRecos; void setActivityState; unavailable();
  };

  const saveReco = (id: string) => {
    const r = recos.find(x => x.id === id);
    void id; void r; void savedRecos; void setSavedRecos; void setRecos; unavailable();
  };

  const dismissReco = (id: string) => {
    void id; void recos; void setRecos; unavailable();
  };

  const toggleTool = (name: string) => {
    void name; void toolsState; void setToolsState; unavailable();
  };

  const createBuild = (name: string) => {
    void name; void setStagesState; void setActive; unavailable();
  };

  const togglePause = () => {
    void setPaused; unavailable();
  };

  return {
    orchestrate, runQuickAction, routeTask, approveDesignBrief, fixQaCoverage,
    acceptReco, saveReco, dismissReco, toggleTool, createBuild, togglePause,
  };
}
