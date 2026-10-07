import { Link } from "@tanstack/react-router";
import { Zap, ArrowRight } from "lucide-react";
import { ProjectSnapshotCard } from "@/domains/projects";
import type { ProjectSnapshot } from "@/app/read-models";

export function ContinueWorking({ snapshots }: { snapshots: ProjectSnapshot[] }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <Zap className="h-3.5 w-3.5 text-muted-foreground" />
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Continue working</h2>
        </div>
        <Link to="/projects" className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
          All projects <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      {snapshots.length === 0 ? (
        <div className="rounded-xl border border-border bg-card px-4 py-6 text-center">
          <p className="text-[11.5px] text-muted-foreground">No active projects.</p>
          <p className="mt-1 text-[10.5px] text-muted-foreground/70">Create one from the Projects workspace to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {snapshots.map((s) => (
            <ProjectSnapshotCard key={s.project.id} snapshot={s} />
          ))}
        </div>
      )}
    </section>
  );
}
