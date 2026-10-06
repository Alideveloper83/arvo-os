/**
 * Public API for the Projects domain.
 *
 * The domain owns the project model and dataset. Application code should read
 * project *data* through `app/read-models/projects.read-model.ts` rather than
 * `initialProjects` directly; the raw dataset stays exported only for the read
 * model and the MCP server tools, which run outside the React layers.
 *
 * `ProjectMiniCard` / `ProjectSnapshotCard` / `ProjectNavGroups` are exported
 * because the Home dashboard and the app shell render project rails, and the
 * cards must stay owned by this domain. Everything else — cards used only by
 * `ProjectsScreen`, the state hooks, badge helpers — is internal.
 */
export { ProjectsScreen } from "./components/ProjectsScreen";
export { ProjectDetailScreen } from "./components/ProjectDetailScreen";
export { ProjectShell } from "./components/ProjectShell";
export { useProjectContext } from "./context/project-context";
export { ProjectMiniCard } from "./components/ProjectMiniCard";
export { ProjectSnapshotCard } from "./components/ProjectSnapshotCard";
export { ProjectNavGroups } from "./components/ProjectNavGroups";
export { useProjectsState } from "./hooks/useProjectsState";

export { initialProjects } from "./data/projects.mock";

export type {
  Project,
  ProjectHealth,
  ProjectStage,
  ProjectStatus,
} from "./types/project.types";
