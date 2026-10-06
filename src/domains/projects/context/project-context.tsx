import { createContext, useContext, type ReactNode } from "react";
import type { Project } from "../types/project.types";

const ProjectContext = createContext<Project | null>(null);

export function ProjectProvider({ project, children }: { project: Project; children: ReactNode }) {
  return <ProjectContext.Provider value={project}>{children}</ProjectContext.Provider>;
}

export function useProjectContext() {
  const project = useContext(ProjectContext);
  if (!project) throw new Error("useProjectContext must be used inside a ProjectProvider");
  return project;
}
