import { useMemo } from "react";
import { storageKeys } from "@/infrastructure/persistence";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { seedAgents } from "../data/agents.mock";
import { createAgent, deleteAgent, setAgentStatus, updateAgent } from "../state/agent-store";
import type { Agent, AgentDraft, AgentPatch, AgentStatus } from "../types/agent.types";

export interface AgentsRoster {
  /** Full roster across every scope; callers filter by project. */
  agents: Agent[];
  create: (draft: AgentDraft) => void;
  update: (id: string, patch: AgentPatch, note?: string) => void;
  remove: (id: string) => void;
  setStatus: (id: string, status: AgentStatus) => void;
}

export function useAgents(): AgentsRoster {
  const [agents, setAgents] = usePersistedState<Agent[]>(storageKeys.agents.roster, seedAgents);

  return useMemo(() => ({
    agents,
    create: (draft: AgentDraft) => setAgents((prev) => createAgent(prev, draft)),
    update: (id: string, patch: AgentPatch, note?: string) => setAgents((prev) => updateAgent(prev, id, patch, note)),
    remove: (id: string) => setAgents((prev) => deleteAgent(prev, id)),
    setStatus: (id: string, status: AgentStatus) => setAgents((prev) => setAgentStatus(prev, id, status)),
  }), [agents, setAgents]);
}
