import { Plus, FolderPlus } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { useProjectSnapshots } from "@/app/read-models";
import type { Project } from "../types/project.types";
import { ProjectCard } from "./ProjectCard";
import { ProjectsList } from "./ProjectsList";

function EmptyState({ onCreate, hasQuery, q }: { onCreate: () => void; hasQuery: boolean; q: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-12 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted mb-3">
        <FolderPlus className="h-5 w-5 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium">{hasQuery ? `No projects match "${q}"` : "No projects yet"}</p>
      <p className="text-xs text-muted-foreground mt-1">
        {hasQuery ? "Try a different search or status filter." : "Create your first project to get started."}
      </p>
      {!hasQuery && (
        <Button size="sm" className="mt-4 h-8 gap-1.5" onClick={onCreate}>
          <Plus className="h-3.5 w-3.5" /> Create project
        </Button>
      )}
    </div>
  );
}

export function ProjectsGrid({
  filtered, view, q, onCreate, onDelete,
}: {
  filtered: Project[];
  view: "grid" | "list";
  q: string;
  onCreate: () => void;
  onDelete: (id: string) => void;
}) {
  if (filtered.length === 0) {
    return <EmptyState onCreate={onCreate} hasQuery={q.length > 0} q={q} />;
  }
  return <ProjectsGridInner filtered={filtered} view={view} onDelete={onDelete} />;
}

function ProjectsGridInner({
  filtered, view, onDelete,
}: {
  filtered: Project[];
  view: "grid" | "list";
  onDelete: (id: string) => void;
}) {
  const snapshots = useProjectSnapshots();
  const byId = new Map(snapshots.map((s) => [s.project.id, s]));
  const shown = filtered.flatMap((p) => {
    const s = byId.get(p.id);
    return s ? [s] : [];
  });
  if (view === "grid") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {shown.map((s) => (
          <ProjectCard key={s.project.id} snapshot={s} onDelete={() => onDelete(s.project.id)} />
        ))}
      </div>
    );
  }
  return <ProjectsList snapshots={shown} onDelete={onDelete} />;
}
