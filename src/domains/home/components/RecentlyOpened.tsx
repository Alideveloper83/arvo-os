import { History } from "lucide-react";
import { ProjectMiniCard } from "@/domains/projects";
import type { ProjectSnapshot } from "@/app/read-models";

export function RecentlyOpened({ snapshots }: { snapshots: ProjectSnapshot[] }) {
  if (!snapshots.length) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <History className="h-3.5 w-3.5 text-muted-foreground" />
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Recently opened</h2>
        </div>
        <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">Scroll →</span>
      </div>
      <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
        {snapshots.map((s) => (
          <ProjectMiniCard key={s.project.id} snapshot={s} />
        ))}
      </div>
    </section>
  );
}
