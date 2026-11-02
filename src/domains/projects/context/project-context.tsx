import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { ProjectRecord } from "../state/project-registry";

/**
 * The project-layout context. One provider (rendered by `ProjectShell`) makes
 * the full registry record — meta plus tasks, documents, memories, agents —
 * available to every project page, so no page loads project data on its own.
 */
interface ProjectContextValue {
  projectId: string;
  record: ProjectRecord;
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({ record, children }: { record: ProjectRecord; children: ReactNode }) {
  const value = useMemo(() => ({ projectId: record.id, record }), [record]);
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProjectContext(): ProjectContextValue {
  const context = useContext(ProjectContext);
  if (!context) throw new Error("useProjectContext must be used inside a ProjectProvider");
  return context;
}
