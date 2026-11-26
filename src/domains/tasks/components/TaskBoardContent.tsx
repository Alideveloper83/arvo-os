import { Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { statusDot, statusLabels } from "../data/task-config";
import type { Task, TaskStatus } from "../types/task.types";
import { TaskCard } from "./TaskCard";
import { TaskColumn } from "./TaskColumn";
import type { TaskView } from "./TaskToolbar";

export interface TaskViewColumn {
  status: TaskStatus;
  tasks: Task[];
}

export function TaskBoardContent({
  columns,
  totalTasks,
  anyVisible,
  view,
  projectId,
  filtersActive,
  draggingId,
  subtasksOf,
  onDropTask,
  onAdd,
  onOpenTask,
  onToggleDone,
  onCardDragStart,
  onCardDragEnd,
  onClearFilters,
  onCreate,
}: {
  columns: TaskViewColumn[];
  totalTasks: number;
  anyVisible: boolean;
  view: TaskView;
  projectId?: string;
  filtersActive: boolean;
  draggingId: string | null;
  subtasksOf: (taskId: string) => Task[];
  onDropTask: (status: TaskStatus, index: number) => void;
  onAdd: (status: TaskStatus) => void;
  onOpenTask: (task: Task) => void;
  onToggleDone: (id: string) => void;
  onCardDragStart: (id: string) => void;
  onCardDragEnd: () => void;
  onClearFilters: () => void;
  onCreate: () => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-x-auto p-3 [scrollbar-width:thin] [scrollbar-color:var(--scrollbar-thumb)_transparent] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--scrollbar-thumb)] md:p-4">
      {totalTasks === 0 ? (
        <TaskEmptyState onCreate={onCreate} />
      ) : !anyVisible ? (
        <TaskFilterEmptyState onClear={onClearFilters} />
      ) : view === "BOARD" ? (
        <div className="flex h-full snap-x gap-3">
          {columns.map((column) => (
            <TaskColumn
              key={column.status}
              column={column}
              draggingId={draggingId}
              showProject={!projectId}
              subtasksOf={subtasksOf}
              onDropTask={onDropTask}
              onAdd={onAdd}
              onOpenTask={onOpenTask}
              onToggleDone={onToggleDone}
              onCardDragStart={onCardDragStart}
              onCardDragEnd={onCardDragEnd}
            />
          ))}
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          {columns
            .filter((column) => column.tasks.length > 0)
            .map((column) => (
              <section key={column.status}>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${statusDot[column.status]}`}
                    aria-hidden="true"
                  />
                  {statusLabels[column.status]}
                  <span className="text-muted-foreground">· {column.tasks.length}</span>
                </div>
                <div className="space-y-1.5">
                  {column.tasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      subtasks={subtasksOf(task.id)}
                      showProject={!projectId}
                      onDragStart={() => {}}
                      onDragEnd={() => {}}
                      onToggle={() => onToggleDone(task.id)}
                      onOpen={() => onOpenTask(task)}
                    />
                  ))}
                </div>
              </section>
            ))}
        </div>
      )}
    </div>
  );
}

function TaskEmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex h-full min-h-64 flex-col items-center justify-center gap-1 text-center">
      <p className="text-sm font-medium">Nothing here yet</p>
      <p className="max-w-xs text-xs text-muted-foreground">
        Create your first task to start moving work forward.
      </p>
      <Button size="sm" className="mt-2 h-8 gap-1.5" onClick={onCreate}>
        <Plus className="h-3.5 w-3.5" /> New Task
      </Button>
    </div>
  );
}

function TaskFilterEmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-1 text-center">
      <p className="text-sm font-medium">No matching tasks</p>
      <p className="text-xs text-muted-foreground">Try a different search or filter.</p>
      <button
        type="button"
        className="mt-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
        onClick={onClear}
      >
        Clear filters
      </button>
    </div>
  );
}
