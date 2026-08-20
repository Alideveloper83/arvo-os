import { useMemo } from "react";
import { initialProjects, type Project } from "@/domains/projects";

export type ProjectSummaries = {
  continueWorking: Project[];
  recentlyOpened: Project[];
};

/** Application-level read model: shapes project data for consumers outside the projects domain. */
export function getProjectSummaries(): ProjectSummaries {
  const pinned = initialProjects.filter((p) => p.pinned && !p.archived);
  const recent = initialProjects.filter((p) => !p.archived);
  const continueWorking = (pinned.length ? pinned : recent).slice(0, 4);
  const recentlyOpened = [...recent]
    .sort((a, b) => (a.lastOpened > b.lastOpened ? 1 : -1))
    .slice(0, 8);
  return { continueWorking, recentlyOpened };
}

export function useProjectSummaries(): ProjectSummaries {
  return useMemo(() => getProjectSummaries(), []);
}
