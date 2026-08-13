import { toast } from "sonner";
import { stages } from "../data/builder.mock";
import { agents } from "../data/agents.mock";
import { routeExplanation } from "../utils/router.utils";
import { nowTime } from "../utils/builder.utils";
import type { AgentStatus } from "../types/agent.types";
import type { BuilderState } from "./useBuilderState";

/** Handlers bound to a BuilderState instance. Mirrors original inline handlers. */
export function useBuilderActions(state: BuilderState) {
  const {
    setPaused, setAgentsState, setActivityState, setOrchestrating,
    setBusy, prompt, selectedModel, setRouting, setPrompt,
    setStagesState, setActive, recos, setRecos, savedRecos, setSavedRecos,
    toolsState, setToolsState,
  } = state;

  const orchestrate = () => {
    setOrchestrating(true);
    setPaused(false);
    setAgentsState((prev) => prev.map((a) => a.status === "idle" || a.status === "waiting"
      ? { ...a, status: "thinking" as AgentStatus, task: "Warming up…", progress: Math.max(5, a.progress) }
      : a));
    setActivityState((prev) => [{ time: nowTime(), agent: "Orchestrator", text: "Kicked off orchestration across 9 agents", tone: "working" as AgentStatus }, ...prev]);
    toast.success("Orchestration started — 9 agents activated");
    setTimeout(() => setOrchestrating(false), 1600);
  };

  const runQuickAction = (label: string) => {
    setBusy(label);
    setTimeout(() => {
      setBusy(null);
      const now = nowTime();
      if (label === "Deploy") {
        setActivityState((p) => [{ time: now, agent: "DevOps", text: "Deployed preview build to Vercel", tone: "completed" as AgentStatus }, ...p]);
        toast.success("Deployment queued — preview URL will be ready in ~90s");
      } else if (label === "Snapshot") {
        toast.success("Snapshot saved to Build Memory");
      } else if (label === "Regenerate") {
        toast.success("Regenerating current stage artifacts…");
      } else if (label === "Share") {
        toast.success("Share link copied to clipboard");
      }
    }, 700);
  };

  const routeTask = () => {
    if (!prompt.trim()) { toast.error("Enter a task first"); return; }
    const r = routeExplanation(prompt, selectedModel);
    setRouting(r);
    const now = nowTime();
    setActivityState((p) => [{ time: now, agent: r.model, text: `Routed: "${prompt.slice(0, 60)}${prompt.length > 60 ? "…" : ""}"`, tone: "working" as AgentStatus }, ...p]);
    toast.success(`Routed to ${r.model}`);
    setPrompt("");
  };

  const approveDesignBrief = () => {
    setActive("design");
    setStagesState(prev => prev.map(s => s.id === "design" ? { ...s, progress: 100, status: "done" } : s));
    setAgentsState(prev => prev.map(a => a.status === "waiting" ? { ...a, status: "working", task: "Design brief unlocked" } : a));
    toast.success("Design Brief approved — 3 agents unblocked");
  };

  const fixQaCoverage = () => {
    setAgentsState(prev => prev.map(a => a.role === "QA" ? { ...a, status: "working", task: "Generating unit tests", progress: 20 } : a));
    toast.success("QA Agent generating tests");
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
      ? { ...x, status: connected ? "disconnected" : "connected", meta: connected ? "Connect" : `Connected · just now` }
      : x));
    toast(connected ? `Disconnected ${name}` : `Connected ${name}`);
  };

  const createBuild = (name: string) => {
    toast.success(`Build "${name}" created`);
    setStagesState(stages.map((s, i) => ({ ...s, status: i === 0 ? "active" : "queued", progress: i === 0 ? 5 : 0 })));
    setAgentsState(agents.map(a => ({ ...a, status: "idle" as AgentStatus, progress: 0 })));
    setActive("idea");
  };

  const togglePause = () => {
    setPaused(!state.paused);
    toast(state.paused ? "Resumed all agents" : "Paused all agents");
  };

  return {
    orchestrate, runQuickAction, routeTask, approveDesignBrief, fixQaCoverage,
    acceptReco, saveReco, dismissReco, toggleTool, createBuild, togglePause,
  };
}
