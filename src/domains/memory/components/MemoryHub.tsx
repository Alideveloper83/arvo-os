import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BrainCircuit, ArrowRight, ChevronDown } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { MoveToProjectMenu } from "@/shared/components/move-to-project-menu";
import { findProject } from "@/app/read-models";
import { useProjects } from "@/domains/projects";
import { useMemoriesCollection } from "@/domains/projects";
import { timeAgo } from "@/shared/utils/time";
import { assignMemory } from "../state/memory-store";

/**
 * Global Memory Center — chronological view over the real memory store,
 * grouped by when memories changed rather than where they live.
 */
export function MemoryHub() {
  const navigate = useNavigate();
  const [items, setMemories] = useMemoriesCollection();
  const projects = useProjects();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const active = items.filter((m) => m.status !== "ARCHIVED");
  const needsReview = active.filter((m) => m.status === "NEEDS_REVIEW");
  const recent = [...active].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 30);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
      <PageHeader
        title="Memory"
        description={active.length
          ? `${active.length} active memories${needsReview.length ? ` · ${needsReview.length} awaiting confirmation` : ""}`
          : "Everything ArVO remembers across your projects"}
      />
      <div className="mt-6">
        {recent.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-4 py-12 text-center">
            <BrainCircuit className="mx-auto h-5 w-5 text-muted-foreground/60" />
            <p className="mt-3 text-[12.5px] text-muted-foreground">No memories recorded yet.</p>
            <p className="mt-1 text-[11px] text-muted-foreground/70">Memories accumulate in each project's Memory tab.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <ul className="divide-y divide-border/50">
              {recent.map((m) => {
                const project = findProject(m.projectId);
                const expanded = expandedId === m.id;
                return (
                  <li key={m.id}>
                    <div className="flex items-center gap-2 pr-3">
                      <button
                        onClick={() => {
                          // A memory whose project is gone has no project tab to open, so
                          // it is read here instead — navigating would dead-end.
                          if (project) navigate({ to: "/projects/$id/$section", params: { id: m.projectId, section: "memory" } });
                          else setExpandedId(expanded ? null : m.id);
                        }}
                        aria-expanded={project ? undefined : expanded}
                        className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-medium">{m.title}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-muted-foreground min-w-0">
                            <span className="truncate">{project?.name ?? "Unassigned"}</span>
                            {m.status === "NEEDS_REVIEW" && (
                              <span className="shrink-0 rounded-full border border-warning/30 bg-warning/10 px-1.5 py-px text-[9px] font-mono uppercase tracking-wider text-warning">Review</span>
                            )}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{timeAgo(m.updatedAt)}</span>
                        {project
                          ? <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground/50" />
                          : <ChevronDown className={`h-3 w-3 shrink-0 text-muted-foreground/50 transition-transform ${expanded ? "rotate-180" : ""}`} />}
                      </button>
                      {!project && (
                        <MoveToProjectMenu
                          projects={projects}
                          itemName={m.title}
                          onMove={(targetId) => setMemories((prev) => assignMemory(prev, m.id, targetId))}
                        />
                      )}
                    </div>
                    {expanded && (
                      <p className="px-4 pb-3 text-[11.5px] leading-relaxed break-words text-muted-foreground">{m.content}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
