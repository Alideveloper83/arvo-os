import { useNavigate } from "@tanstack/react-router";
import { BookOpenText, ArrowRight, FolderKanban, Inbox } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { MoveToProjectMenu } from "@/shared/components/move-to-project-menu";
import { useProjects } from "@/domains/projects";
import { useDocumentsCollection } from "@/domains/projects";
import { assignKnowledge } from "../state/knowledge-store";
import { ProjectKnowledge } from "./ProjectKnowledge";
import { timeAgo } from "@/shared/utils/time";

export function KnowledgeScreen({ projectId }: { projectId?: string }) {
  const navigate = useNavigate();
  const [all, setDocuments] = useDocumentsCollection();
  const allProjects = useProjects();

  if (!projectId) {
    const projects = allProjects.filter((p) => !p.archived);
    const liveIds = new Set(allProjects.map((p) => p.id));
    const byProject = projects
      .map((p) => ({ project: p, items: all.filter((k) => k.projectId === p.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) }))
      .filter((g) => g.items.length > 0);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const addedThisWeek = all.filter((k) => k.createdAt >= weekAgo).length;
    // Items whose project no longer exists: deleting a project keeps its data,
    // so it has to stay reachable here rather than vanishing from every view.
    const unassigned = all
      .filter((k) => !k.projectId || !liveIds.has(k.projectId))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    return (
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Knowledge"
          description={all.length
            ? `${all.length} items across ${byProject.length} project${byProject.length === 1 ? "" : "s"} · ${addedThisWeek} added this week`
            : "Everything your teams have captured, in one place"}
        />
        <div className="mt-6 space-y-3">
          {byProject.length === 0 && unassigned.length === 0 ? (
            <div className="rounded-xl border border-border bg-card px-4 py-12 text-center">
              <BookOpenText className="mx-auto h-5 w-5 text-muted-foreground/60" />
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
          {unassigned.length > 0 && (
            <div className="rounded-xl border border-dashed border-border bg-card/60 p-4">
              <div className="flex items-center gap-2">
                <Inbox className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <p className="truncate text-[13px] font-medium">Unassigned</p>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">{unassigned.length}</span>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground/70">
                Kept when their project was deleted. Move one into a project to bring it back.
              </p>
              <ul className="mt-2.5 space-y-1">
                {unassigned.map((k) => (
                  <li key={k.id} className="-mx-1 flex min-w-0 items-center gap-2 rounded-md px-1">
                    <span className="h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50" />
                    <span className="truncate text-[11.5px] text-muted-foreground">{k.title}</span>
                    <span className="ml-auto shrink-0 font-mono text-[10px] text-muted-foreground/60 tabular-nums">{timeAgo(k.updatedAt)}</span>
                    <MoveToProjectMenu
                      projects={projects}
                      itemName={k.title}
                      onMove={(targetId) => setDocuments((prev) => assignKnowledge(prev, k.id, targetId))}
                    />
                  </li>
                ))}
              </ul>
            </div>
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
