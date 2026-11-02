import type { ProjectSnapshot } from "@/app/read-models";
import { ProjectRow } from "./ProjectRow";

export function ProjectsList({ snapshots }: { snapshots: ProjectSnapshot[] }) {
  return (
    <div className="space-y-1.5">
      {snapshots.map((s) => (
        <ProjectRow key={s.project.id} snapshot={s} />
      ))}
    </div>
  );
}
