import { useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { getProjectDirectory } from "@/app/read-models";
import { useTaskBoard } from "../hooks/useTaskBoard";
import { TaskColumn } from "./TaskColumn";
import { TaskDialog } from "./TaskDialog";
import type { Task, TaskDraft, TaskStatus } from "../types/task.types";

export function TasksScreen({ projectId }: { projectId?: string }) {
  const board = useTaskBoard(projectId);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [creatingStatus, setCreatingStatus] = useState<TaskStatus | null>(null);

  const dialogOpen = editingTask !== null || creatingStatus !== null;
  const projects = getProjectDirectory().map((p) => ({ id: p.id, name: p.name }));

  const closeDialog = () => {
    setEditingTask(null);
    setCreatingStatus(null);
  };

  const handleSubmit = (draft: TaskDraft) => {
    const normalized: TaskDraft = {
      ...draft,
      assigneeId: draft.assigneeId?.trim() || undefined,
      dueDate: draft.dueDate || undefined,
    };
    if (editingTask) board.update(editingTask.id, normalized);
    else board.create(normalized);
    closeDialog();
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3rem)]">
      <PageHeader
        title="Tasks"
        description="Drag to reorder · ⌘N to create"
        actions={
          <Button size="sm" className="h-8 gap-1.5" onClick={() => setCreatingStatus("TODO")}>
            <Plus className="h-3.5 w-3.5" /> New task
          </Button>
        }
      />
      <div className="flex-1 overflow-x-auto p-6">
        <div className="flex gap-3 min-w-max h-full">
          {board.columns.map((col) => (
            <TaskColumn
              key={col.status}
              column={col}
              draggingId={board.draggingId}
              showProject={!projectId}
              subtasksOf={board.subtasksOf}
              onDropTask={(status, index) => {
                if (board.draggingId) board.move(board.draggingId, status, index);
              }}
              onAdd={(status) => setCreatingStatus(status)}
              onOpenTask={setEditingTask}
              onToggleDone={board.toggleDone}
              onCardDragStart={board.setDraggingId}
              onCardDragEnd={() => board.setDraggingId(null)}
            />
          ))}
        </div>
      </div>
      <TaskDialog
        open={dialogOpen}
        task={editingTask}
        defaultStatus={creatingStatus ?? "TODO"}
        lockedProjectId={projectId}
        projects={projects}
        candidateParents={board.tasks}
        onSubmit={handleSubmit}
        onDelete={(id) => { board.remove(id); closeDialog(); }}
        onOpenChange={(open) => { if (!open) closeDialog(); }}
      />
    </div>
  );
}
