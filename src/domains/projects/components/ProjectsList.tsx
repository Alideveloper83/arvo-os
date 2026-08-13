import type { Project } from "../types/project.types";
import { ProjectRow } from "./ProjectRow";

export function ProjectsList({ filtered, onDelete }: { filtered: Project[]; onDelete: (id: string) => void }) {
  return (
    <div className="space-y-1.5">
      {filtered.map((p) => (
        <ProjectRow key={p.id} project={p} onDelete={() => onDelete(p.id)} />
      ))}
    </div>
  );
}
