import { Pause, Pencil, Play, Trash2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/shared/ui/button";
import { MoveToProjectMenu } from "@/shared/components/move-to-project-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/shared/ui/sheet";
import type { LinkedResource, LinkedTask } from "@/app/read-models";
import { agentIdentity } from "@/app/read-models/agent-identity";
import type { Agent } from "../types/agent.types";
import { timeAgo, formatStamp } from "../utils/format";
import { CapabilityChip, IdentityBlock, ScopeBadge, StatusChip } from "./AgentIdentity";
import { DetailSection } from "@/shared/components/detail-section";
import { DetailRow } from "@/shared/components/detail-row";

function ResourceRow({ item }: { item: LinkedResource }) {
  return (
    <li className="flex min-w-0 items-center gap-2.5 px-1.5 py-1.5 text-[13px]">
      <span className="line-clamp-1 min-w-0 flex-1 break-words">{item.title}</span>
      <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
        {item.typeLabel}
      </span>
    </li>
  );
}

/** Agent reader drawer — identity, capability declaration, live references, config history. */
export function AgentDetailSheet({
  agent,
  projectName,
  projects,
  tasks,
  knowledge,
  memory,
  onClose,
  onEdit,
  onMove,
  onTogglePause,
  onDelete,
}: {
  agent: Agent | null;
  projectName: string | null;
  /** Live projects offered when this agent's project no longer exists. */
  projects: readonly { id: string; name: string }[];
  /** Assigned tasks resolved through the agents read model (id order). */
  tasks: LinkedTask[];
  knowledge: LinkedResource[];
  memory: LinkedResource[];
  onClose: () => void;
  onEdit: () => void;
  /** Reassign an orphaned agent into a live project. */
  onMove: (projectId: string) => void;
  onTogglePause: () => void;
  onDelete: () => void;
}) {
  const role = agentIdentity(agent?.role);
  const running = agent?.status === "active";

  return (
    <Sheet
      open={agent !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-l border-border p-0 sm:max-w-[420px] lg:max-w-[460px]"
      >
        {agent && (
          <>
            <div className="relative shrink-0 border-b border-border/60 px-5 pb-4 pt-5">
              <div className="flex items-start gap-3">
                <IdentityBlock agent={agent} size="lg" />
                <div className="min-w-0 flex-1">
                  <p
                    className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${role.accent}`}
                  >
                    {agent.role}
                    {agent.specialization && (
                      <span className="normal-case tracking-normal font-normal text-muted-foreground">
                        · {agent.specialization}
                      </span>
                    )}
                  </p>
                  <SheetTitle className="mt-1 max-w-[85%] font-display text-[17px] leading-snug font-semibold break-words">
                    {agent.name}
                  </SheetTitle>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 pl-14 text-[11px] text-muted-foreground">
                <StatusChip status={agent.status} />
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span>
                  {agent.scope === "universal"
                    ? "Universal scope"
                    : (projectName ?? "Project scope")}
                </span>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span>Updated {timeAgo(agent.updatedAt)}</span>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <DetailSection label="Overview">
                <p className="text-[13.5px] leading-[1.65] whitespace-pre-line break-words text-foreground/90">
                  {agent.description || (
                    <span className="text-muted-foreground">No brief recorded yet.</span>
                  )}
                </p>
                <div className="mt-3 space-y-0.5">
                  <DetailRow label="Status" value={<StatusChip status={agent.status} />} />
                  <DetailRow
                    label="Scope"
                    value={
                      agent.scope === "universal" ? (
                        <ScopeBadge label="Universal" />
                      ) : (
                        <span className="flex items-center justify-end gap-2">
                          <ScopeBadge label={projectName ?? "Unassigned"} />
                          {!projectName && (
                            <MoveToProjectMenu
                              projects={projects}
                              itemName={agent.name}
                              onMove={onMove}
                            />
                          )}
                        </span>
                      )
                    }
                  />
                  <DetailRow
                    label="Last active"
                    value={agent.lastActiveAt ? formatStamp(agent.lastActiveAt) : "Not started"}
                  />
                </div>
              </DetailSection>

              {agent.capabilities.length > 0 && (
                <DetailSection label="Capabilities">
                  <div className="flex flex-wrap gap-1.5">
                    {agent.capabilities.map((c) => (
                      <CapabilityChip key={c} label={c} />
                    ))}
                  </div>
                </DetailSection>
              )}

              {agent.skills.length > 0 && (
                <DetailSection label="Skills">
                  <div className="flex flex-wrap gap-1">
                    {agent.skills.map((s) => (
                      <span
                        key={s}
                        className="rounded bg-accent/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </DetailSection>
              )}

              <DetailSection label="Current work">
                {tasks.length === 0 ? (
                  <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                    No tasks assigned yet.
                  </p>
                ) : (
                  <ul className="space-y-0.5">
                    {tasks.map((t) => (
                      <li key={t.id}>
                        <Link
                          to="/projects/$id/$section"
                          params={{ id: t.projectId, section: "tasks" }}
                          className="flex min-w-0 items-center gap-2.5 rounded-md px-1.5 py-1.5 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 hover:bg-accent/50"
                          aria-label={`Open ${t.title} in project tasks`}
                        >
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${t.statusDot}`}
                            aria-hidden="true"
                          />
                          <span
                            className={`line-clamp-1 min-w-0 flex-1 break-words ${t.done ? "text-muted-foreground line-through decoration-muted-foreground/40" : ""}`}
                          >
                            {t.title}
                          </span>
                          <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                            {t.statusLabel}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {tasks.filter((t) => !t.done).length} open · {tasks.filter((t) => t.done).length}{" "}
                  done
                  <span className="text-muted-foreground/70">
                    {" "}
                    · tasks live in the project board; the agent is assigned by reference.
                  </span>
                </p>
              </DetailSection>

              {agent.scope === "project" && (knowledge.length > 0 || memory.length > 0) && (
                <DetailSection label="Context access">
                  {knowledge.length > 0 && (
                    <>
                      <p className="mb-1 text-[11px] text-muted-foreground">Knowledge</p>
                      <ul className="space-y-0.5">
                        {knowledge.map((k) => (
                          <ResourceRow key={k.id} item={k} />
                        ))}
                      </ul>
                    </>
                  )}
                  {memory.length > 0 && (
                    <>
                      <p
                        className={`text-[11px] text-muted-foreground ${knowledge.length > 0 ? "mt-3 mb-1" : "mb-1"}`}
                      >
                        Memory
                      </p>
                      <ul className="space-y-0.5">
                        {memory.map((m) => (
                          <ResourceRow key={m.id} item={m} />
                        ))}
                      </ul>
                    </>
                  )}
                </DetailSection>
              )}

              {agent.activity.length > 0 && (
                <DetailSection label="Recent activity">
                  <ul className="space-y-2">
                    {agent.activity.map((a) => (
                      <li key={a.id} className="flex items-baseline gap-2 text-[12.5px]">
                        <span className="shrink-0 rounded border border-border/70 px-1 py-px font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                          {a.kind}
                        </span>
                        <span className="min-w-0 flex-1 break-words text-foreground/90">
                          {a.text}
                        </span>
                        <span className="shrink-0 text-[10.5px] text-muted-foreground">
                          {timeAgo(a.at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                    Configuration events only for now — run and execution history appears once
                    agents execute work.
                  </p>
                </DetailSection>
              )}

              <div className="space-y-1 border-t border-border/60 pt-3.5 text-[11px] text-muted-foreground">
                <p>Created {formatStamp(agent.createdAt)}</p>
                <p>Updated {formatStamp(agent.updatedAt)}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-5 py-3">
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
                onClick={onDelete}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Delete
              </Button>
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={onTogglePause}>
                  {running ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" /> Activate
                    </>
                  )}
                </Button>
                <Button size="sm" className="h-8 gap-1.5" onClick={onEdit}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                </Button>
              </div>
            </div>
          </>
        )}
        <SheetDescription className="sr-only">Agent details</SheetDescription>
      </SheetContent>
    </Sheet>
  );
}
