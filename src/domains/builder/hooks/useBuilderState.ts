import { useEffect, useMemo, useState } from "react";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { findProject, useAgentRoster } from "@/app/read-models";
import type { StageId, ToolItem, ActivityEntry, Recommendation, HealthMetric, Stage } from "../types/builder.types";
import type { AgentStatus } from "../types/agent.types";
import type { ArtifactPreview } from "../types/artifact.types";
import { computeOverallHealth, computeOverallProgress } from "../utils/builder.utils";
import { DEFAULT_BUILD_ID, buildStorageKey } from "../data/build-context";

// Default stage definitions for Builder UI
const defaultStages: Stage[] = [
  { id: "idea", name: "Idea", short: "Idea", icon: (props: any) => null, status: "done", progress: 100, owner: "Builder", task: "Initialize", artifacts: 0 },
  { id: "planning", name: "Planning", short: "Plan", icon: (props: any) => null, status: "done", progress: 100, owner: "Builder", task: "Plan", artifacts: 0 },
  { id: "design", name: "Design", short: "Design", icon: (props: any) => null, status: "done", progress: 100, owner: "Builder", task: "Design", artifacts: 0 },
  { id: "development", name: "Development", short: "Dev", icon: (props: any) => null, status: "done", progress: 100, owner: "Builder", task: "Develop", artifacts: 0 },
  { id: "testing", name: "Testing", short: "Test", icon: (props: any) => null, status: "done", progress: 100, owner: "Builder", task: "Test", artifacts: 0 },
  { id: "deployment", name: "Deployment", short: "Deploy", icon: (props: any) => null, status: "done", progress: 100, owner: "Builder", task: "Deploy", artifacts: 0 },
  { id: "monitoring", name: "Monitoring", short: "Monitor", icon: (props: any) => null, status: "done", progress: 100, owner: "Builder", task: "Monitor", artifacts: 0 },
];

/**
 * The single authoritative Builder state. Every Builder component reads and
 * writes through this hook (or `useBuilderActions`, which wraps it) — there is
 * deliberately no second Builder store.
 *
 * `buildId` scopes persisted state so each build keeps its own pause/tool
 * settings. Agent truth is NOT kept here: Forge reads the real agent roster
 * through the application read model, so "N agents active" always corresponds
 * to Agent records. Pipeline stages and tools remain unavailable until a real
 * build provider is connected.
 */
export function useBuilderState(buildId: string = DEFAULT_BUILD_ID) {
  const [active, setActive] = useState<StageId>("design");
  const [selectedModel, setSelectedModel] = useState("Auto");
  const [paused, setPaused] = usePersistedState(buildStorageKey(buildId, "paused"), false);
  const [prompt, setPrompt] = useState("");

  const [stagesState, setStagesState] = useState<Stage[]>(defaultStages);
  const [activityState, setActivityState] = useState<ActivityEntry[]>([]);
  // Icons are React components and cannot be serialized to localStorage — persist
  // only the plain fields and re-attach icons from the static tool catalog.
  const [persistedTools, setPersistedTools] = usePersistedState(
    buildStorageKey(buildId, "tools:v2"),
    [],
  );
  const toolsState: ToolItem[] = persistedTools;
  const setToolsState = (next: ToolItem[]) =>
    setPersistedTools(next.map(({ name, status, meta }) => ({ name, status, meta })));
  const [recos, setRecos] = useState<Recommendation[]>([]);
  const [savedRecos, setSavedRecos] = useState<Recommendation[]>([]);

  const [exportOpen, setExportOpen] = useState(false);
  const [newBuildOpen, setNewBuildOpen] = useState(false);
  const [orchestrating, setOrchestrating] = useState(false);
  const [routing, setRouting] = useState<{ model: string; why: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [artifactPreview, setArtifactPreview] = useState<ArtifactPreview | null>(null);
  const [memoryOpen, setMemoryOpen] = useState<string | null>(null);

  // Real agent truth: the roster from the Agent Center store, scoped when this
  // Forge is opened from a project (universal agents are always included).
  const realProject = useMemo(() => findProject(buildId), [buildId]);
  const roster = useAgentRoster();
  const scopedAgents = useMemo(
    () => (realProject ? roster.filter((a) => a.projectId === realProject.id || a.scope === "universal") : roster),
    [roster, realProject],
  );
  const agentsActive = scopedAgents.filter((a) => a.status === "active").length;

  const current = stagesState.find((s) => s.id === active);
  const overall = computeOverallProgress(stagesState);
  const overallHealth = computeOverallHealth([]);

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
    buildId,
    active, setActive,
    selectedModel, setSelectedModel,
    paused, setPaused,
    prompt, setPrompt,
    stagesState, setStagesState,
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
    current, overall, overallHealth,
    realProject, scopedAgents, agentsActive, agentsTotal: scopedAgents.length,
  };
}

export type BuilderState = ReturnType<typeof useBuilderState>;
export type { AgentStatus };