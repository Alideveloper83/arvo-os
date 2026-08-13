import { useEffect } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Agent, AgentStatus } from "../types/agent.types";

/** Live agent simulation — ticks while not paused, bumping progress of active agents. */
export function useAgentSimulation(paused: boolean, setAgentsState: Dispatch<SetStateAction<Agent[]>>) {
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setAgentsState((prev) => prev.map((a) => {
        if (a.status === "working" || a.status === "thinking") {
          const bump = Math.random() * 3;
          const next = Math.min(100, a.progress + bump);
          if (next >= 100) return { ...a, progress: 100, status: "completed" as AgentStatus };
          return { ...a, progress: next };
        }
        return a;
      }));
    }, 1400);
    return () => clearInterval(t);
  }, [paused, setAgentsState]);
}
