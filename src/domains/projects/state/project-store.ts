import { readJSON, writeJSON } from "@/infrastructure/persistence";
import { storageKeys } from "@/infrastructure/persistence";
import { initialProjects } from "../data/projects.mock";
import type { Project } from "../types/project.types";

/**
 * Frontend project source for the current phase.
 *
 * Seed projects remain read-only fixtures while created projects are persisted
 * locally. Every consumer resolves the merged collection through this module.
 */
export function getProjects(): Project[] {
  const created = readJSON<Project[]>(storageKeys.projects.created, []);
  return [
    ...created,
    ...initialProjects.filter((project) => !created.some((item) => item.id === project.id)),
  ];
}

export function findProject(id: string): Project | undefined {
  return getProjects().find((project) => project.id === id);
}

export function saveProject(project: Project) {
  const created = readJSON<Project[]>(storageKeys.projects.created, []);
  writeJSON(storageKeys.projects.created, [
    project,
    ...created.filter((item) => item.id !== project.id),
  ]);
}

export function removeProject(id: string) {
  const created = readJSON<Project[]>(storageKeys.projects.created, []);
  writeJSON(storageKeys.projects.created, created.filter((project) => project.id !== id));
}
