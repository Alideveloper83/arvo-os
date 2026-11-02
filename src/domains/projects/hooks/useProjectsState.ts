import { useMemo, useState } from "react";
import type { Project } from "../types/project.types";
import { useProjects } from "./useProjects";
import { saveProject } from "../state/project-store";

export type StatusFilter = "all" | "archived" | Project["status"];

export function useProjectsState() {
  const projects = useProjects();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [openNew, setOpenNew] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");

  const nonArchived = useMemo(() => projects.filter((p) => !p.archived), [projects]);
  const archived = useMemo(() => projects.filter((p) => p.archived), [projects]);

  const scoped = status === "archived" ? archived : nonArchived;

  const filtered = useMemo(() => {
    return scoped.filter((p) =>
      (status === "all" || status === "archived" || p.status === status) &&
      p.name.toLowerCase().includes(q.toLowerCase())
    );
  }, [scoped, status, q]);

  const counts = useMemo(() => ({
    all: nonArchived.length,
    active: nonArchived.filter((p) => p.status === "active").length,
    planning: nonArchived.filter((p) => p.status === "planning").length,
    paused: nonArchived.filter((p) => p.status === "paused").length,
    shipped: nonArchived.filter((p) => p.status === "shipped").length,
    archived: archived.length,
    total: projects.length,
  }), [projects, nonArchived, archived]);

  const addProject = (p: Project) => saveProject(p);

  return { q, setQ, status, setStatus, openNew, setOpenNew, view, setView, filtered, counts, addProject };
}
