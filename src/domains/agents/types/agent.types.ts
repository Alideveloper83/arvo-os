import type { UserOwnedRecord } from "@/shared/types/record-contract";

export const AGENT_STATUSES = ["active", "idle", "paused", "draft"] as const;
export type AgentStatus = (typeof AGENT_STATUSES)[number];

export const AGENT_SCOPES = ["universal", "project"] as const;
export type AgentScope = (typeof AGENT_SCOPES)[number];

export const AGENT_ROLES = ["Management", "Development", "Research", "Design", "Writing", "QA"] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];

export const AGENT_ICON_KEYS = ["clipboard", "code", "search", "palette", "pen", "shield", "chart", "rocket"] as const;
export type AgentIconKey = (typeof AGENT_ICON_KEYS)[number];

/** Only configuration events exist today; execution activity arrives with real agent runs. */
export const AGENT_ACTIVITY_KINDS = ["config"] as const;
export type AgentActivityKind = (typeof AGENT_ACTIVITY_KINDS)[number];

export interface AgentActivityEntry {
  id: string;
  kind: AgentActivityKind;
  text: string;
  at: string;
}

/**
 * Authoritative agent model. An Agent is a persistent AI worker with an
 * identity, a role and declared capabilities — not a chat persona. Execution
 * fields (runs, queues, tool calls) are intentionally absent; the shape is
 * ready for them. `assignedTaskIds`, `knowledgeAccess` and `memoryAccess`
 * reference the Task, Knowledge and Memory stores by id; nothing is duplicated.
 */
export interface Agent {
  id: string;
  origin?: import("@/shared/types/record-contract").RecordOrigin;
  name: string;
  description: string;
  scope: AgentScope;
  /** Required when scope is "project"; absent for universal agents. */
  projectId?: string;
  role: AgentRole;
  specialization: string;
  status: AgentStatus;
  icon: AgentIconKey;
  capabilities: string[];
  skills: string[];
  assignedTaskIds: string[];
  knowledgeAccess: string[];
  memoryAccess: string[];
  activity: AgentActivityEntry[];
  createdAt: string;
  updatedAt: string;
  /** ISO stamp of the last observed work; absent means never run. */
  lastActiveAt?: string;
}

/** Production agent configuration contract; execution remains deferred. */
export type AgentRecord = Agent & UserOwnedRecord;

export interface AgentDraft {
  name: string;
  description?: string;
  scope: AgentScope;
  projectId?: string;
  role: AgentRole;
  specialization?: string;
  /** Defaults to "draft" when omitted — new agents are configured, not live. */
  status?: AgentStatus;
  icon?: AgentIconKey;
  capabilities?: string[];
  skills?: string[];
  knowledgeAccess?: string[];
  memoryAccess?: string[];
}

export type AgentPatch = Partial<Omit<Agent, "id" | "createdAt">>;
