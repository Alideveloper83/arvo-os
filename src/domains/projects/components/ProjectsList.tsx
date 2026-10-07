import type { ProjectSnapshot } from "@/app/read-models";
import { ProjectRow } from "./ProjectRow";

export function ProjectsList({ snapshots, onDelete }: { snapshots: ProjectSnapshot[]; onDelete: (id: string) => void }) {
  return (
    <div className="space-y-1.5">
      {snapshots.map((s) => (
        <ProjectRow key={s.project.id} snapshot={s} onDelete={() => onDelete(s.project.id)} />
      ))}
    </div>
  );
}
