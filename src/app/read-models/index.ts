/**
 * Application read models — the sanctioned seam between domains.
 *
 * A read model exposes the slice of one domain's data that other parts of the
 * application need, so consumers depend on an application-level contract
 * instead of another domain's dataset. Dependency direction is always
 * `consumer → read model → owning domain`, never domain → domain.
 */
export {
  getProjectSummaries,
  getProjectStats,
  getProjectDirectory,
  findProject,
  useProjectSummaries,
  useProjectStats,
} from "./projects.read-model";
export type { Project, ProjectSummaries, ProjectStats } from "./projects.read-model";

export { getRecentConversations, useRecentConversations } from "./workspace.read-model";
export type { Conversation } from "./workspace.read-model";

export { getActivityFeed, getActivityByBucket, useActivityFeed } from "./activity.read-model";
export type { ActivityItem, ActivityKind, ActivityBucket } from "./activity.read-model";
