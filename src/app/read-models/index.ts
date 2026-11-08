/**
 * Application read models — the sanctioned seam between domains.
 *
 * A read model exposes the slice of one domain's data that other parts of the
 * application need, so consumers depend on an application-level contract
 * instead of another domain's dataset. Dependency direction is always
 * `consumer → read model → owning domain`, never domain → domain.
 *
 * Composition read models (`activity`, `projects` snapshots, `home`) derive
 * cross-domain views from the authoritative stores — screens never render
 * decorative copies of counts or events.
 */
export {
  getProjectSummaries,
  getProjectStats,
  getProjectDirectory,
  useProjectDirectory,
  useAssignableProjects,
  findProject,
  projectIdForName,
  retiredProjectSeeds,
  suggestProject,
  useProjectSummaries,
  useProjectStats,
  useProjectSnapshots,
  useProjectSnapshot,
  useProjectTasks,
  useProjectKnowledge,
  useProjectMemory,
  useProjectAgents,
  buildProjectSnapshot,
  projectSnapshotFor,
} from "./projects.read-model";
export type {
  Project,
  ProjectSummaries,
  ProjectStats,
  ProjectSnapshot,
} from "./projects.read-model";

export { conversationWorkHash, conversationWorkPath, formatConversationTime, useProjectChatCount, useRecentConversations } from "./workspace.read-model";
export {
  BUCKET_LABEL,
  BUCKET_ORDER,
  bucketOf,
  DRAFT_CHAT_ID,
  deriveTitle,
  matchConversation,
  matchesConversation,
  rankConversations,
  searchConversations,
} from "./workspace.read-model";
export type { Conversation, ConversationMatch } from "./workspace.read-model";

export { useSystemActivity, bucketActivity, lastActivityAgo } from "./activity.read-model";
export type { ActivityItem, ActivityDomain, ActivityBucket } from "./activity.read-model";

export { useHomeComposition } from "./home.read-model";
export type { HomeComposition, HomeFocusTask, HomeWorkload } from "./home.read-model";

export {
  useLinkedTasks,
  useLinkedKnowledge,
  useLinkedMemory,
  pickById,
  useAgentRoster,
  agentIdentity,
  AGENT_GLYPH_LIBRARY,
} from "./agents.read-model";
export type { LinkedTask, LinkedResource, AgentIdentityView } from "./agents.read-model";

export { useInboxAttention, useInboxReadState, useInboxProjects } from "./inbox.read-model";
export type { AttentionItem, InboxTarget } from "./inbox.read-model";
