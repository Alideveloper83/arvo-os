import { useState, type DragEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { statusDot, statusLabels } from "../data/task-config";
import type { Task, TaskStatus } from "../types/task.types";
import { TaskCard } from "./TaskCard";

export function TaskColumn({ column, draggingId, showProject, subtasksOf, onDropTask, onAdd, onOpenTask, onToggleDone, onCardDragStart, onCardDragEnd }: {
  column: { status: TaskStatus; tasks: Task[] };
  draggingId: string | null;
  showProject: boolean;
  subtasksOf: (id: string) => Task[];
  onDropTask: (status: TaskStatus, index: number) => void;
  onAdd: (status: TaskStatus) => void;
  onOpenTask: (task: Task) => void;
  onToggleDone: (id: string) => void;
  onCardDragStart: (id: string) => void;
  onCardDragEnd: () => void;
}) {
  const { status, tasks } = column;
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [isOver, setIsOver] = useState(false);

  const indexFromEvent = (e: DragEvent<HTMLElement>, i: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return e.clientY > rect.top + rect.height / 2 ? i + 1 : i;
  };

  const commitDrop = () => {
    if (draggingId) onDropTask(status, dropIndex ?? tasks.length);
    setDropIndex(null);
    setIsOver(false);
  };

  const indicator = <div className="my-0.5 h-0.5 rounded-full bg-primary/60" />;

  return (
    <div
      className={`flex max-h-full w-72 shrink-0 snap-start flex-col self-start rounded-lg bg-card/40 transition-shadow duration-150 ${
        isOver && draggingId ? "ring-1 ring-inset ring-primary/25" : ""
      }`}
      onDragOver={(e) => {
        if (!draggingId) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setIsOver(true);
      }}
      onDrop={(e) => {
        if (!draggingId) return;
        e.preventDefault();
        commitDrop();
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDropIndex(null);
          setIsOver(false);
        }
      }}
    >
      <div className="flex shrink-0 items-center justify-between px-2.5 pb-1.5 pt-2">
        <div className="flex items-center gap-1.5 text-xs">
          <span className={`h-1.5 w-1.5 rounded-full ${statusDot[status]}`} aria-hidden="true" />
          <h3 className="font-medium">{statusLabels[status]}</h3>
          <span className="text-muted-foreground">· {tasks.length}</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5 text-muted-foreground transition-colors duration-150 hover:text-foreground"
          aria-label={`New task in ${statusLabels[status]}`}
          onClick={() => onAdd(status)}
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>
      <div className="min-h-0 space-y-1.5 overflow-y-auto px-1.5 pb-2 [scrollbar-width:thin] [scrollbar-color:var(--scrollbar-thumb)_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--scrollbar-thumb)]">
        {tasks.map((task, i) => (
          <div
            key={task.id}
            onDragOver={(e) => {
              if (!draggingId) return;
              e.preventDefault();
              setDropIndex(indexFromEvent(e, i));
            }}
          >
            {dropIndex === i && indicator}
            <TaskCard
              task={task}
              subtasks={subtasksOf(task.id)}
              showProject={showProject}
              isDragging={draggingId === task.id}
              onDragStart={() => onCardDragStart(task.id)}
              onDragEnd={onCardDragEnd}
              onToggle={() => onToggleDone(task.id)}
              onOpen={() => onOpenTask(task)}
            />
          </div>
        ))}
        {dropIndex === tasks.length && tasks.length > 0 && indicator}
        {tasks.length === 0 && (
          <div className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border/50 p-3 text-center">
            {dropIndex !== null && indicator}
            <p className="text-[11px] text-muted-foreground">Nothing here yet</p>
            <button
              type="button"
              className="text-[11px] font-medium text-primary underline-offset-2 transition-colors duration-150 hover:underline"
              onClick={() => onAdd(status)}
            >
              New Task
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
