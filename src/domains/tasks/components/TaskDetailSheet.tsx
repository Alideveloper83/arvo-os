import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { MoveToProjectMenu } from "@/shared/components/move-to-project-menu";
import {
  Sheet, SheetContent, SheetDescription, SheetTitle,
} from "@/shared/ui/sheet";
import { findProject } from "@/app/read-models";
import { priorityColor, priorityLabel, statusDot, statusLabels } from "../data/task-config";
import { formatDueLong } from "../utils/date";
import type { Task } from "../types/task.types";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

function FieldLabel({ children }: { children: string }) {
  return <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{children}</p>;
}

/** Read-only task detail drawer. All mutations delegate to the existing board ops. */
export function TaskDetailSheet({ task, subtasks, parentTask, showProject, projects, onClose, onEdit, onMove, onToggleDone }: {
  task: Task | null;
  subtasks: Task[];
  parentTask: Task | null;
  showProject: boolean;
  projects: readonly { id: string; name: string }[];
  onClose: () => void;
  onEdit: () => void;
  /** Reassign an orphaned task (its project was deleted) into a live project. */
  onMove: (projectId: string) => void;
  onToggleDone: () => void;
}) {
  const doneCount = subtasks.filter((t) => t.status === "DONE").length;

  return (
    <Sheet open={task !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-l border-border p-0 sm:max-w-[420px] lg:max-w-[460px]"
      >
        {task && (
          <>
            <div className="shrink-0 border-b border-border px-5 py-4 pr-12">
              <SheetTitle className="text-[15px] leading-snug font-semibold">{task.title}</SheetTitle>
              <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${statusDot[task.status]}`} aria-hidden="true" />
                  {statusLabels[task.status]}
                </span>
                <span aria-hidden="true">·</span>
                <span className={priorityColor[task.priority]}>{priorityLabel[task.priority]}</span>
                {showProject && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{findProject(task.projectId)?.name ?? "Unassigned"}</span>
                    {!findProject(task.projectId) && (
                      <MoveToProjectMenu
                        projects={projects}
                        itemName={task.title}
                        onMove={onMove}
                      />
                    )}
                  </>
                )}
                <span className="ml-auto flex shrink-0 items-center gap-1.5">
                  {task.assigneeId ? (
                    <>
                      <Avatar className="h-5 w-5">
                        <AvatarFallback className="bg-muted text-[9px]">{task.assigneeId}</AvatarFallback>
                      </Avatar>
                      <span>{task.assigneeId}</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground/80">Unassigned</span>
                  )}
                </span>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
              <div>
                <FieldLabel>Description</FieldLabel>
                <p className="mt-1 text-sm leading-relaxed break-words text-foreground/90">
                  {task.description || <span className="text-muted-foreground">No description.</span>}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <FieldLabel>Due</FieldLabel>
                  <p className="mt-1 text-sm">
                    {task.dueDate ? formatDueLong(task.dueDate) : <span className="text-muted-foreground">No due date</span>}
                  </p>
                </div>
                <div>
                  <FieldLabel>Status</FieldLabel>
                  <p className="mt-1 flex items-center gap-1.5 text-sm">
                    <span className={`h-1.5 w-1.5 rounded-full ${statusDot[task.status]}`} aria-hidden="true" />
                    {statusLabels[task.status]}
                  </p>
                </div>
              </div>

              {subtasks.length > 0 && (
                <div>
                  <div className="flex items-center justify-between">
                    <FieldLabel>Subtasks</FieldLabel>
                    <p className="text-xs text-muted-foreground">
                      {doneCount} / {subtasks.length} completed
                    </p>
                  </div>
                  <div
                    className="mt-2 h-1 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={doneCount}
                    aria-valuemin={0}
                    aria-valuemax={subtasks.length}
                  >
                    <div
                      className="h-full rounded-full bg-primary/70 transition-all duration-200"
                      style={{ width: `${Math.round((doneCount / subtasks.length) * 100)}%` }}
                    />
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {subtasks.map((sub) => (
                      <li key={sub.id} className="flex items-center gap-2 text-[13px]">
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDot[sub.status]}`} aria-hidden="true" />
                        <span className={`min-w-0 break-words text-[13px] ${sub.status === "DONE" ? "text-muted-foreground line-through" : "text-foreground/90"}`}>
                          {sub.title}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {parentTask && (
                <div>
                  <FieldLabel>Parent</FieldLabel>
                  <p className="mt-1 text-sm text-foreground/90">{parentTask.title}</p>
                </div>
              )}

              <div className="space-y-1 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
                <p>Created {fmtDate(task.createdAt)} · {fmtTime(task.createdAt)}</p>
                <p>Updated {fmtDate(task.updatedAt)} · {fmtTime(task.updatedAt)}</p>
                {task.completedAt && <p>Completed {fmtDate(task.completedAt)}</p>}
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-5 py-3">
              <Button size="sm" variant="outline" className="h-8" onClick={onEdit}>Edit</Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-muted-foreground"
                onClick={onToggleDone}
              >
                {task.status === "DONE" ? "Reopen" : "Mark done"}
              </Button>
            </div>
          </>
        )}
        <SheetDescription className="sr-only">Task details</SheetDescription>
      </SheetContent>
    </Sheet>
  );
}
