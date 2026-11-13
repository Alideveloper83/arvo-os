import {
  AGENT_ACTIVITY_KINDS,
  type Agent,
  type AgentActivityEntry,
  type AgentDraft,
  type AgentPatch,
  type AgentStatus,
} from "../types/agent.types";
import { agentIdentity } from "@/app/read-models/agent-identity";

export function newAgentId(): string {
  return `ag-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function activityEntry(text: string): AgentActivityEntry {
  return {
    id: `av-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    kind: AGENT_ACTIVITY_KINDS[0],
    text,
    at: new Date().toISOString(),
  };
}

export const statusNote: Record<AgentStatus, string> = {
  active: "Agent activated",
  idle: "Marked idle",
  paused: "Agent paused",
  draft: "Set back to draft",
};

export function createAgent(agents: Agent[], draft: AgentDraft): Agent[] {
  const stamp = new Date().toISOString();
  const agent: Agent = {
    id: newAgentId(),
    origin: "user",
    name: draft.name.trim(),
    description: draft.description?.trim() ?? "",
    scope: draft.scope,
    projectId: draft.scope === "project" ? draft.projectId : undefined,
    role: draft.role,
    specialization: draft.specialization?.trim() ?? "",
    status: draft.status ?? "draft",
    icon: draft.icon ?? agentIdentity(draft.role).defaultIcon,
    capabilities: draft.capabilities ?? [],
    skills: draft.skills ?? [],
    assignedTaskIds: [],
    knowledgeAccess: draft.scope === "project" ? (draft.knowledgeAccess ?? []) : [],
    memoryAccess: draft.scope === "project" ? (draft.memoryAccess ?? []) : [],
    activity: [activityEntry("Agent created")],
    createdAt: stamp,
    updatedAt: stamp,
    lastActiveAt: draft.status === "active" ? stamp : undefined,
  };
  return [...agents, agent];
}

export function updateAgent(agents: Agent[], id: string, patch: AgentPatch, note?: string): Agent[] {
  const target = agents.find((a) => a.id === id);
  if (!target) return agents;
  const stamp = new Date().toISOString();
  const updated: Agent = {
    ...target,
    ...patch,
    id: target.id,
    createdAt: target.createdAt,
    updatedAt: stamp,
    lastActiveAt: patch.status === "active" ? stamp : (patch.status ? undefined : target.lastActiveAt),
    activity: [...(note ? [activityEntry(note)] : []), ...target.activity].slice(0, 12),
  };
  return agents.map((a) => (a.id === id ? updated : a));
}

export function deleteAgent(agents: Agent[], id: string): Agent[] {
  return agents.filter((a) => a.id !== id);
}

export function setAgentStatus(agents: Agent[], id: string, status: AgentStatus): Agent[] {
  const target = agents.find((a) => a.id === id);
  if (!target || target.status === status) return agents;
  return updateAgent(agents, id, { status }, statusNote[status]);
}

/** Case-insensitive match across name, role, specialization, description, capabilities and skills. */
export function matchesAgent(agent: Agent, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    agent.name.toLowerCase().includes(q) ||
    agent.role.toLowerCase().includes(q) ||
    agent.specialization.toLowerCase().includes(q) ||
    agent.description.toLowerCase().includes(q) ||
    agent.capabilities.some((c) => c.toLowerCase().includes(q)) ||
    agent.skills.some((s) => s.toLowerCase().includes(q))
  );
}
