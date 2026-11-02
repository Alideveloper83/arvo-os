import { useSyncExternalStore } from "react";
import { getProjects, getServerProjects, subscribeProjects } from "../state/project-store";
import type { Project } from "../types/project.types";

/**
 * The single reactive read of the authoritative Project registry.
 *
 * Every screen that lists, filters or displays projects (directly or through a
 * read model) derives from this hook, so a mutation anywhere — rename, pin,
 * archive, delete — updates all mounted consumers without remounting them.
 */
export function useProjects(): Project[] {
  return useSyncExternalStore(subscribeProjects, getProjects, getServerProjects);
}
