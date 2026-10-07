import { ArrowDown, ArrowUp, CalendarDays, CircleAlert, ListTree, Minus } from "lucide-react";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Checkbox } from "@/shared/ui/checkbox";
import { findProject } from "@/app/read-models";
import { priorityColor, priorityLabel } from "../data/tasks.mock";
import { dueDisplay, formatDue } from "../utils/date";
import type { Task, TaskPriority } from "../types/task.types";

const priorityIcon: Record<TaskPriority, typeof Minus> = {
  URGENT: CircleAlert,
  HIGH: ArrowUp,
  MEDIUM: Minus,
  LOW: ArrowDown,
};

export function TaskCard({ task, subtasks, showProject, isDragging = false, onDragStart, onDragEnd, onToggle, onOpen }: {
  task: Task;
  subtasks: Task[];
  showProject: boolean;
  isDragging?: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const doneCount = subtasks.filter((t) => t.status === "DONE").length;
  const done = task.status === "DONE";
  const PriorityIcon = priorityIcon[task.priority];
  const due = task.dueDate
    ? done
      ? { label: formatDue(task.dueDate), overdue: false }
      : dueDisplay(task.dueDate)
    : null;

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", task.id);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={`cursor-grab rounded-md border border-border/50 bg-card px-2.5 py-2 transition-all duration-150 hover:border-border hover:shadow-sm active:cursor-grabbing ${
        done ? "opacity-60" : ""
      } ${isDragging ? "opacity-40 ring-1 ring-primary/40" : ""}`}
    >
      <div className="flex items-start gap-2">
        <Checkbox
          className="mt-0.5 shrink-0"
          checked={done}
          onCheckedChange={onToggle}
          aria-label={done ? "Reopen task" : "Complete task"}
        />
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <p className={`truncate text-[13px] leading-snug ${done ? "text-muted-foreground line-through decoration-muted-foreground/50" : ""}`}>
            {task.title}
          </p>
        </button>
        {task.assigneeId && (
          <Avatar className="h-5 w-5 shrink-0">
            <AvatarFallback className="bg-muted text-[9px]">{task.assigneeId}</AvatarFallback>
          </Avatar>
        )}
      </div>
      <div className="mt-1.5 flex items-center gap-2.5 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1 font-medium">
          <PriorityIcon className={`h-3 w-3 ${priorityColor[task.priority]}`} />
          {priorityLabel[task.priority]}
        </span>
        {due && (
          <span className={`flex items-center gap-1 ${due.overdue && !done ? "font-medium text-destructive/90" : ""}`}>
            <CalendarDays className="h-3 w-3" />
            {due.label}
          </span>
        )}
        {subtasks.length > 0 && (
          <span className="flex items-center gap-1">
            <ListTree className="h-3 w-3" />
            {doneCount}/{subtasks.length} {subtasks.length === 1 ? "subtask" : "subtasks"}
          </span>
        )}
        {showProject && (
          <Badge variant="outline" className="ml-auto h-4 shrink-0 px-1.5 font-normal text-[10px]">
            {findProject(task.projectId)?.name ?? task.projectId}
          </Badge>
        )}
      </div>
      {subtasks.length > 0 && (
        <div
          className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted"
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
      )}
    </div>
  );
}
