import { useMemo, useState } from "react";
import { initialProjects } from "../data/projects.mock";
import type { Project } from "../types/project.types";

export type StatusFilter = "all" | Project["status"];

export function useProjectsState() {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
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

  const addProject = (p: Project) => setProjects((cur) => [p, ...cur]);
  const remove = (id: string) => setProjects((cur) => cur.filter((p) => p.id !== id));

  return { projects, q, setQ, status, setStatus, openNew, setOpenNew, view, setView, filtered, counts, addProject, remove };
}
