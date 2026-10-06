import { Calendar, Flag, ListTree } from "lucide-react";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Checkbox } from "@/shared/ui/checkbox";
import { findProject } from "@/app/read-models";
import { priorityColor } from "../data/tasks.mock";
import type { Task } from "../types/task.types";

export function TaskCard({ task, subtasks, showProject, onDragStart, onDragEnd, onToggle, onOpen }: {
  task: Task;
  subtasks: Task[];
  showProject: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const doneCount = subtasks.filter((t) => t.status === "DONE").length;

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", task.id);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className="group rounded-lg border border-border bg-card p-3 hover:border-foreground/20 hover:shadow-card transition-all cursor-grab"
    >
      <div className="flex items-start gap-2">
        <Checkbox
          className="mt-0.5"
          checked={task.status === "DONE"}
          onCheckedChange={onToggle}
          aria-label={task.status === "DONE" ? "Reopen task" : "Complete task"}
        />
        <div className="flex-1 min-w-0">
          <button type="button" className="w-full text-left" onClick={onOpen}>
            <p className="text-sm leading-snug">{task.title}</p>
          </button>
          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
            {showProject && (
              <Badge variant="outline" className="h-4 px-1.5 text-[10px] font-normal">
                {findProject(task.projectId)?.name ?? task.projectId}
              </Badge>
            )}
            {task.dueDate && (
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Calendar className="h-2.5 w-2.5" />{task.dueDate}
              </span>
            )}
            {subtasks.length > 0 && (
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <ListTree className="h-2.5 w-2.5" />{doneCount}/{subtasks.length}
              </span>
            )}
          </div>
        </div>
      </div>
      {subtasks.length > 0 && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={subtasks.length}>
          <div className="h-full bg-primary/60" style={{ width: `${Math.round((doneCount / subtasks.length) * 100)}%` }} />
        </div>
      )}
      <div className="mt-2.5 flex items-center justify-between">
        <Flag className={`h-3 w-3 ${priorityColor[task.priority]}`} />
        {task.assigneeId && (
          <Avatar className="h-5 w-5"><AvatarFallback className="text-[9px] bg-muted">{task.assigneeId}</AvatarFallback></Avatar>
        )}
      </div>
    </div>
  );
}
