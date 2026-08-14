import { Link } from "@tanstack/react-router";
import { Zap, ArrowRight } from "lucide-react";
import { ProjectSnapshotCard } from "@/domains/projects/components/ProjectSnapshotCard";
import type { Project } from "@/domains/projects";

export function ContinueWorking({ projects }: { projects: Project[] }) {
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {projects.map((p) => (
          <ProjectSnapshotCard key={p.id} project={p} />
        ))}
      </div>
    </section>
  );
}
