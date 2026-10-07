import { useMemo } from "react";
import type { Project } from "@/domains/projects";
import { getProjects, findProject as findStoredProject } from "@/domains/projects/state/project-store";

/**
 * Application-level read model for projects.
 *
 * Anything outside the projects domain — the Home dashboard, the Profile
 * screen, the app shell's search, the command palette, route metadata — reads
 * project data from here instead of reaching into the domain's dataset. The
 * domain owns the model and the data; this module owns the selections the rest
 * of the application needs.
 */
export type { Project };

export type ProjectSummaries = {
  continueWorking: Project[];
  recentlyOpened: Project[];
};

export type ProjectStats = {
  total: number;
  pinned: Project[];
};

const active = () => getProjects().filter((p) => !p.archived);

/** Shapes project data for the Home dashboard's two project rails. */
export function getProjectSummaries(): ProjectSummaries {
  const recent = active();
  const pinned = recent.filter((p) => p.pinned);
  const continueWorking = (pinned.length ? pinned : recent).slice(0, 4);
  const recentlyOpened = [...recent]
    .sort((a, b) => (a.lastOpened > b.lastOpened ? 1 : -1))
    .slice(0, 8);
  return { continueWorking, recentlyOpened };
}

/** Portfolio counts and pins, used by the Profile screen. */
export function getProjectStats(): ProjectStats {
  return { total: getProjects().length, pinned: active().filter((p) => p.pinned) };
}

/**
 * Every project for search surfaces (global search, command palette). Archived
 * projects are included on purpose — they stay findable by name.
 */
export function getProjectDirectory(limit?: number): Project[] {
  const projects = getProjects();
  return limit == null ? projects : projects.slice(0, limit);
}

/** Single project lookup, used by `/projects/$id` route metadata. */
export function findProject(id: string): Project | undefined {
  return findStoredProject(id);
}

export function useProjectSummaries(): ProjectSummaries {
  return useMemo(() => getProjectSummaries(), []);
}

export function useProjectStats(): ProjectStats {
  return useMemo(() => getProjectStats(), []);
}
