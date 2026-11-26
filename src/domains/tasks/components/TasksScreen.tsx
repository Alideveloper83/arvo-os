import { useMemo, useState } from "react";
import { useProjects } from "@/domains/projects";
import { useTaskBoard } from "../hooks/useTaskBoard";
import { priorityRank } from "../data/task-config";
import type { Task, TaskDraft, TaskStatus } from "../types/task.types";
import { TaskBoardContent, type TaskViewColumn } from "./TaskBoardContent";
import { TaskDetailSheet } from "./TaskDetailSheet";
import { TaskDialog } from "./TaskDialog";
import {
  TaskToolbar,
  type TaskPriorityFilter,
  type TaskSortMode,
  type TaskView,
} from "./TaskToolbar";

export function TasksScreen({ projectId }: { projectId?: string }) {
  const board = useTaskBoard(projectId);
  const projects = useProjects().map((project) => ({ id: project.id, name: project.name }));
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [creatingStatus, setCreatingStatus] = useState<TaskStatus | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriorityFilter>("ALL");
  const [sort, setSort] = useState<TaskSortMode>("MANUAL");
  const [view, setView] = useState<TaskView>("BOARD");

  const detailTask = detailId ? (board.tasks.find((task) => task.id === detailId) ?? null) : null;
  const filtersActive = query.trim() !== "" || priorityFilter !== "ALL" || sort !== "MANUAL";
  const columns = useMemo<TaskViewColumn[]>(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return board.columns.map((column) => {
      let tasks = column.tasks.filter(
        (task) =>
          (priorityFilter === "ALL" || task.priority === priorityFilter) &&
          (!normalizedQuery ||
            task.title.toLowerCase().includes(normalizedQuery) ||
            task.description.toLowerCase().includes(normalizedQuery)),
      );
      if (sort === "DUE")
        tasks = [...tasks].sort((a, b) =>
          (a.dueDate ?? "\uffff").localeCompare(b.dueDate ?? "\uffff"),
        );
      if (sort === "PRIORITY")
        tasks = [...tasks].sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority]);
      return { status: column.status, tasks };
    });
  }, [board.columns, priorityFilter, query, sort]);

  const closeDialog = () => {
    setEditingTask(null);
    setCreatingStatus(null);
  };

  const handleSubmit = async (draft: TaskDraft) => {
    const normalized = {
      ...draft,
      assigneeId: draft.assigneeId?.trim() || undefined,
      dueDate: draft.dueDate || undefined,
    };
    const saved = editingTask
      ? await board.update(editingTask.id, normalized)
      : await board.create(normalized);
    if (saved) closeDialog();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <TaskToolbar
        query={query}
        priorityFilter={priorityFilter}
        sort={sort}
        view={view}
        onQueryChange={setQuery}
        onPriorityChange={setPriorityFilter}
        onSortChange={setSort}
        onViewChange={setView}
        onCreate={() => setCreatingStatus("TODO")}
      />
      <TaskBoardContent
        columns={columns}
        totalTasks={board.tasks.length}
        anyVisible={columns.some((column) => column.tasks.length > 0)}
        view={view}
        projectId={projectId}
        filtersActive={filtersActive}
        draggingId={board.draggingId}
        subtasksOf={board.subtasksOf}
        onDropTask={(status, index) => {
          if (board.draggingId)
            board.move(board.draggingId, status, filtersActive ? Number.MAX_SAFE_INTEGER : index);
        }}
        onAdd={setCreatingStatus}
        onOpenTask={(task) => setDetailId(task.id)}
        onToggleDone={board.toggleDone}
        onCardDragStart={board.setDraggingId}
        onCardDragEnd={() => board.setDraggingId(null)}
        onClearFilters={() => {
          setQuery("");
          setPriorityFilter("ALL");
          setSort("MANUAL");
        }}
        onCreate={() => setCreatingStatus("TODO")}
      />
      <TaskDialog
        open={editingTask !== null || creatingStatus !== null}
        task={editingTask}
        defaultStatus={creatingStatus ?? "TODO"}
        lockedProjectId={projectId}
        projects={projects}
        candidateParents={board.tasks}
        onSubmit={handleSubmit}
        onDelete={async (id) => {
          if (await board.remove(id)) closeDialog();
        }}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      />
      <TaskDetailSheet
        task={detailTask}
        subtasks={detailTask ? board.subtasksOf(detailTask.id) : []}
        parentTask={
          detailTask?.parentTaskId
            ? (board.tasks.find((task) => task.id === detailTask.parentTaskId) ?? null)
            : null
        }
        showProject={!projectId}
        projects={projects}
        onClose={() => setDetailId(null)}
        onMove={async (targetId) => {
          if (detailTask && (await board.update(detailTask.id, { projectId: targetId })))
            setDetailId(null);
        }}
        onEdit={() => {
          if (detailTask) {
            setEditingTask(detailTask);
            setDetailId(null);
          }
        }}
        onToggleDone={() => {
          if (detailTask) board.toggleDone(detailTask.id);
        }}
      />
    </div>
  );
}
