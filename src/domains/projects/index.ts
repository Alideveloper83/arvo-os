/**
 * Public API for the Projects domain.
 *
 * The domain owns the project model and the unified Project Registry in
 * `state/project-registry.ts` — one persisted document holding every project
 * record with its tasks, documents, memories and agents embedded. Application
 * code reads project data reactively via `useProjectRegistry`/`useProjects` or
 * the `app/read-models` selections — never the raw seed dataset.
 * `state/project-store.ts` remains only as a legacy import bridge.
 *
 * `ProjectMiniCard` / `ProjectSnapshotCard` / `ProjectNavGroups` are exported
 * because the Home dashboard and the app shell render project rails, and the
 * cards must stay owned by this domain. `ProjectActivity` and `ProjectSettings`
 * are exported because they are section screens the app-level project router
 * composes, exactly like the other domain screens the router renders. Everything
 * else is internal — cards used only by `ProjectsScreen`, badge helpers, and
 * `ProjectShell` with its `PROJECT_SECTIONS` table, which `ProjectDetailScreen`
 * composes inside this domain, and the registry's record/state types, which no
 * layer outside this domain names.
 */
export { ProjectsScreen } from "./components/ProjectsScreen";
export { ProjectDetailScreen } from "./components/ProjectDetailScreen";
export { ProjectActivity } from "./components/ProjectActivity";
export { ProjectSettings } from "./components/ProjectSettings";
export { useProjectContext } from "./context/project-context";
export { ProjectMiniCard } from "./components/ProjectMiniCard";
export { ProjectSnapshotCard } from "./components/ProjectSnapshotCard";
export { ProjectNavGroups } from "./components/ProjectNavGroups";
export { useProjectsState } from "./hooks/useProjectsState";
export { useProjects } from "./hooks/useProjects";
export {
  useProjectRegistry, useRegistry, useTasksCollection, useDocumentsCollection,
  useMemoriesCollection, useAgentsCollection,
} from "./hooks/useProjectRegistry";
export {
  findProject,
  getProjects,
  newProjectDraft,
  retiredDemoSeeds,
  saveProject,
} from "./state/project-store";
export {
  getRegistry,
  subscribeRegistry,
  subscribeRegistryStatus,
  getRegistryStatus,
  getServerRegistryStatus,
  confirmMigration,
  acknowledgeMigration,
  retryInitialization,
  writeFailureMessage,
} from "./state/project-registry";
export type { RegistryStatus, RecoveryReason, WriteResult, WriteFailure } from "./state/project-registry";

export type {
  Project,
  ProjectHealth,
  ProjectStage,
  ProjectStatus,
  ProjectVisibility,
} from "./types/project.types";
