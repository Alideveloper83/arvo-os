import { useNavigate } from "@tanstack/react-router";
import { BookOpen, ArrowRight, FolderKanban } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { getProjectDirectory } from "@/app/read-models";
import { useAllKnowledge } from "../hooks/useKnowledge";
import { ProjectKnowledge } from "./ProjectKnowledge";
import { timeAgo } from "@/shared/utils/time";

export function KnowledgeScreen({ projectId }: { projectId?: string }) {
  const navigate = useNavigate();
  const all = useAllKnowledge();

  if (!projectId) {
    const projects = getProjectDirectory().filter((p) => !p.archived);
    const byProject = projects
      .map((p) => ({ project: p, items: all.filter((k) => k.projectId === p.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) }))
      .filter((g) => g.items.length > 0);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const addedThisWeek = all.filter((k) => k.createdAt >= weekAgo).length;

    return (
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Knowledge"
          description={all.length
            ? `${all.length} items across ${byProject.length} project${byProject.length === 1 ? "" : "s"} · ${addedThisWeek} added this week`
            : "Everything your teams have captured, in one place"}
        />
        <div className="mt-6 space-y-3">
          {byProject.length === 0 ? (
            <div className="rounded-xl border border-border bg-card px-4 py-12 text-center">
              <BookOpen className="mx-auto h-5 w-5 text-muted-foreground/60" />
              <p className="mt-3 text-[12.5px] text-muted-foreground">No knowledge captured yet.</p>
              <p className="mt-1 text-[11px] text-muted-foreground/70">Open a project's Knowledge tab to add specs, decisions and references.</p>
            </div>
          ) : (
            byProject.map(({ project, items }) => (
              <button
                key={project.id}
                onClick={() => navigate({ to: "/projects/$id/$section", params: { id: project.id, section: "knowledge" } })}
                className="group flex w-full items-start gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border/60 bg-muted/40 text-sm leading-none">{project.icon}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[13px] font-medium">{project.name}</p>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">{items.length}</span>
                  </div>
                  <ul className="mt-1.5 space-y-0.5">
                    {items.slice(0, 3).map((k) => (
                      <li key={k.id} className="flex items-center gap-2 min-w-0">
                        <span className="h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50" />
                        <span className="truncate text-[11.5px] text-muted-foreground">{k.title}</span>
                        <span className="ml-auto shrink-0 font-mono text-[10px] text-muted-foreground/60 tabular-nums">{timeAgo(k.updatedAt)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
              </button>
            ))
          )}
          {byProject.length > 0 && projects.length > byProject.length && (
            <p className="flex items-center justify-center gap-1.5 pt-1 text-[10.5px] text-muted-foreground/70">
              <FolderKanban className="h-3 w-3" />
              {projects.length - byProject.length} project{projects.length - byProject.length === 1 ? "" : "s"} without knowledge yet
            </p>
          )}
        </div>
      </div>
    );
  }

  return <ProjectKnowledge projectId={projectId} />;
}
