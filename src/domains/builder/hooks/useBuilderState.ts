import { useEffect, useState } from "react";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { stages, activity, tools, initialRecos, health } from "../data/builder.mock";
import { agents } from "../data/agents.mock";
import type { StageId, ToolItem } from "../types/builder.types";
import type { AgentStatus } from "../types/agent.types";
import type { ArtifactPreview } from "../types/artifact.types";
import { computeOverallHealth, computeOverallProgress } from "../utils/builder.utils";
import { useAgentSimulation } from "./useAgentSimulation";

/** Central state for the Builder screen. Mirrors the original monolithic component's state. */
export function useBuilderState() {
  const [active, setActive] = useState<StageId>("design");
  const [selectedModel, setSelectedModel] = useState("Auto");
  const [paused, setPaused] = usePersistedState("arvo:builder:paused", false);
  const [prompt, setPrompt] = useState("");

  const [stagesState, setStagesState] = useState(stages);
  const [agentsState, setAgentsState] = useState(agents);
  const [activityState, setActivityState] = useState(activity);
  // Icons are React components and cannot be serialized to localStorage — persist
  // only the plain fields and re-attach icons from the static tool catalog.
  const [persistedTools, setPersistedTools] = usePersistedState(
    "arvo:builder:tools:v2",
    tools.map(({ name, status, meta }) => ({ name, status, meta })),
  );
  const toolsState: ToolItem[] = persistedTools.map((t) => ({
    ...t,
    icon: tools.find((x) => x.name === t.name)?.icon ?? tools[0].icon,
  }));
  const setToolsState = (next: ToolItem[]) =>
    setPersistedTools(next.map(({ name, status, meta }) => ({ name, status, meta })));
  const [recos, setRecos] = useState(initialRecos);
  const [savedRecos, setSavedRecos] = useState<typeof initialRecos>([]);

  const [exportOpen, setExportOpen] = useState(false);
  const [newBuildOpen, setNewBuildOpen] = useState(false);
  const [orchestrating, setOrchestrating] = useState(false);
  const [routing, setRouting] = useState<{ model: string; why: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [artifactPreview, setArtifactPreview] = useState<ArtifactPreview | null>(null);
  const [memoryOpen, setMemoryOpen] = useState<string | null>(null);

  const current = stagesState.find((s) => s.id === active)!;
  const overall = computeOverallProgress(stagesState);
  const overallHealth = computeOverallHealth(health);
  const running = agentsState.filter((a) => a.status === "working" || a.status === "thinking").length;

  useAgentSimulation(paused, setAgentsState);

  // Keyboard: arrow keys navigate stages
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const inField = tag === "INPUT" || tag === "TEXTAREA";
      if (!inField && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        const i = stagesState.findIndex((s) => s.id === active);
        const next = e.key === "ArrowRight" ? Math.min(i + 1, stagesState.length - 1) : Math.max(i - 1, 0);
        setActive(stagesState[next].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, stagesState]);

  return {
    active, setActive,
    selectedModel, setSelectedModel,
    paused, setPaused,
    prompt, setPrompt,
    stagesState, setStagesState,
    agentsState, setAgentsState,
    activityState, setActivityState,
    toolsState, setToolsState,
    recos, setRecos,
    savedRecos, setSavedRecos,
    exportOpen, setExportOpen,
    newBuildOpen, setNewBuildOpen,
    orchestrating, setOrchestrating,
    routing, setRouting,
    busy, setBusy,
    artifactPreview, setArtifactPreview,
    memoryOpen, setMemoryOpen,
    current, overall, overallHealth, running,
  };
}

export type BuilderState = ReturnType<typeof useBuilderState>;
export type { AgentStatus };
