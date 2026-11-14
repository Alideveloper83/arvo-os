/**
 * Legacy bridge — the authoritative store is `project-registry.ts`, the single
 * unified Project Registry holding every project record with its sub-entity
 * collections embedded. This module only preserves the pre-consolidation
 * import surface; it holds no state of its own.
 */
export {
  duplicateProject,
  findRecord as findProject,
  getProjects,
  getServerProjects,
  newProjectDraft,
  removeProject,
  retiredDemoSeeds,
  saveProject,
  setArchived,
  subscribeRegistry as subscribeProjects,
  togglePin,
  updateProject,
  writeFailureMessage,
} from "./project-registry";
export type { ProjectDraftOverrides, WriteResult, WriteFailure } from "./project-registry";
