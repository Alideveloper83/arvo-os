import { useState, type DragEvent } from "react";
import { Plus } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { statusLabels } from "../data/tasks.mock";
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

  const indexFromEvent = (e: DragEvent<HTMLElement>, i: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return e.clientY > rect.top + rect.height / 2 ? i + 1 : i;
  };

  const commitDrop = () => {
    if (draggingId) onDropTask(status, dropIndex ?? tasks.length);
    setDropIndex(null);
  };

  const indicator = <div className="h-0.5 rounded-full bg-primary/60" />;

  return (
    <div
      className="w-72 flex flex-col rounded-xl border border-border bg-muted/20"
      onDragOver={(e) => {
        if (!draggingId) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      }}
      onDrop={(e) => {
        if (!draggingId) return;
        e.preventDefault();
        commitDrop();
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropIndex(null);
      }}
    >
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-medium uppercase tracking-wider">{statusLabels[status]}</h3>
          <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">{tasks.length}</Badge>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`New task in ${statusLabels[status]}`} onClick={() => onAdd(status)}><Plus className="h-3 w-3" /></Button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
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
              onDragStart={() => onCardDragStart(task.id)}
              onDragEnd={onCardDragEnd}
              onToggle={() => onToggleDone(task.id)}
              onOpen={() => onOpenTask(task)}
            />
          </div>
        ))}
        {dropIndex === tasks.length && tasks.length > 0 && indicator}
        {tasks.length === 0 && (
          <div className="min-h-16 rounded-lg border border-dashed border-border/60">
            {dropIndex !== null && indicator}
          </div>
        )}
      </div>
    </div>
  );
}
