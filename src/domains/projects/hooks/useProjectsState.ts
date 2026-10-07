import { useMemo, useState } from "react";
import type { Project } from "../types/project.types";
import { getProjects, removeProject, saveProject } from "../state/project-store";

export type StatusFilter = "all" | Project["status"];

export function useProjectsState() {
  const [projects, setProjects] = useState<Project[]>(getProjects);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [openNew, setOpenNew] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");

  const filtered = useMemo(() => {
    return projects.filter((p) =>
      (status === "all" || p.status === status) &&
      p.name.toLowerCase().includes(q.toLowerCase())
    );
  }, [projects, q, status]);

  const counts = useMemo(() => ({
    all: projects.length,
    active: projects.filter((p) => p.status === "active").length,
    planning: projects.filter((p) => p.status === "planning").length,
    paused: projects.filter((p) => p.status === "paused").length,
    shipped: projects.filter((p) => p.status === "shipped").length,
  }), [projects]);

  const addProject = (p: Project) => {
    setProjects((cur) => [p, ...cur.filter((project) => project.id !== p.id)]);
    saveProject(p);
  };
  const remove = (id: string) => {
    setProjects((cur) => cur.filter((p) => p.id !== id));
    removeProject(id);
  };

  return { projects, q, setQ, status, setStatus, openNew, setOpenNew, view, setView, filtered, counts, addProject, remove };
}
