import { useMemo } from "react";
import { useAgentsCollection } from "@/domains/projects";
import { createAgent, deleteAgent, setAgentStatus, updateAgent } from "../state/agent-store";
import type { Agent, AgentDraft, AgentPatch, AgentStatus } from "../types/agent.types";

export interface AgentsRoster {
  /** Full roster across every scope; callers filter by project. */
  agents: Agent[];
  create: (draft: AgentDraft) => Promise<boolean>;
  update: (id: string, patch: AgentPatch, note?: string) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  setStatus: (id: string, status: AgentStatus) => Promise<boolean>;
}

export function useAgents(): AgentsRoster {
  const [agents, setAgents] = useAgentsCollection();

  return useMemo(() => ({
    agents,
    create: (draft: AgentDraft) => setAgents((prev) => createAgent(prev, draft)),
    update: (id: string, patch: AgentPatch, note?: string) => setAgents((prev) => updateAgent(prev, id, patch, note)),
    remove: (id: string) => setAgents((prev) => deleteAgent(prev, id)),
    setStatus: (id: string, status: AgentStatus) => setAgents((prev) => setAgentStatus(prev, id, status)),
  }), [agents, setAgents]);
}
