import { useMemo, useState } from "react";
import { Columns3, List, Plus, Search } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/shared/ui/select";
import { useProjects } from "@/domains/projects";
import { useTaskBoard } from "../hooks/useTaskBoard";
import { priorityLabel, priorityRank, statusDot, statusLabels } from "../data/task-config";
import {
  TASK_PRIORITIES,
  type Task, type TaskDraft, type TaskPriority, type TaskStatus,
} from "../types/task.types";
import { TaskCard } from "./TaskCard";
import { TaskColumn } from "./TaskColumn";
import { TaskDetailSheet } from "./TaskDetailSheet";
import { TaskDialog } from "./TaskDialog";

type PriorityFilter = "ALL" | TaskPriority;
type SortMode = "MANUAL" | "DUE" | "PRIORITY";

export function TasksScreen({ projectId }: { projectId?: string }) {
  const board = useTaskBoard(projectId);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [creatingStatus, setCreatingStatus] = useState<TaskStatus | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("ALL");
  const [sort, setSort] = useState<SortMode>("MANUAL");
  const [view, setView] = useState<"BOARD" | "LIST">("BOARD");

  const dialogOpen = editingTask !== null || creatingStatus !== null;
  const projects = useProjects().map((p) => ({ id: p.id, name: p.name }));
  const detailTask = detailId ? board.tasks.find((t) => t.id === detailId) ?? null : null;
  const filtersActive = query.trim() !== "" || priorityFilter !== "ALL" || sort !== "MANUAL";

  // Search/filter/sort only reshape the view; the store always sees full-column indices.
  const columns = useMemo(() => {
    const q = query.trim().toLowerCase();
    return board.columns.map((col) => {
      let tasks = col.tasks.filter(
        (t) =>
          (priorityFilter === "ALL" || t.priority === priorityFilter) &&
          (!q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)),
      );
      if (sort === "DUE") {
        tasks = [...tasks].sort((a, b) => (a.dueDate ?? "\uffff").localeCompare(b.dueDate ?? "\uffff"));
      }
      if (sort === "PRIORITY") {
        tasks = [...tasks].sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority]);
      }
      return { status: col.status, tasks };
    });
  }, [board.columns, query, priorityFilter, sort]);

  const anyVisible = columns.some((col) => col.tasks.length > 0);

  const closeDialog = () => {
    setEditingTask(null);
    setCreatingStatus(null);
  };

  const handleSubmit = async (draft: TaskDraft) => {
    const normalized: TaskDraft = {
      ...draft,
      assigneeId: draft.assigneeId?.trim() || undefined,
      dueDate: draft.dueDate || undefined,
    };
    const saved = editingTask ? await board.update(editingTask.id, normalized) : await board.create(normalized);
    if (saved) closeDialog();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-4 py-3 md:px-6">
        <div className="mr-auto min-w-0">
          <h1 className="text-base font-semibold tracking-tight">Tasks</h1>
          <p className="text-xs text-muted-foreground">Plan, organize, and move work forward.</p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks"
            aria-label="Search tasks"
            className="h-8 w-36 pl-8 text-sm md:w-44"
          />
        </div>
        <Select value={priorityFilter} onValueChange={(v) => setPriorityFilter(v as PriorityFilter)}>
          <SelectTrigger className="h-8 w-auto min-w-[7.5rem] text-xs" aria-label="Filter by priority">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All priorities</SelectItem>
            {TASK_PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>{priorityLabel[p]} priority</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as SortMode)}>
          <SelectTrigger className="h-8 w-auto min-w-[6.5rem] text-xs" aria-label="Sort tasks">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="MANUAL">Manual order</SelectItem>
            <SelectItem value="DUE">Due date</SelectItem>
            <SelectItem value="PRIORITY">Priority</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex shrink-0 rounded-md border border-input">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Board view"
            className={`h-8 w-8 rounded-br-none rounded-bl-none transition-colors duration-150 ${
              view === "BOARD" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => setView("BOARD")}
          >
            <Columns3 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="List view"
            className={`h-8 w-8 rounded-tr-none rounded-tl-none transition-colors duration-150 ${
              view === "LIST" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => setView("LIST")}
          >
            <List className="h-3.5 w-3.5" />
          </Button>
        </div>
        <Button size="sm" className="h-8 gap-1.5" onClick={() => setCreatingStatus("TODO")}>
          <Plus className="h-3.5 w-3.5" /> New Task
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-x-auto p-3 [scrollbar-width:thin] [scrollbar-color:var(--scrollbar-thumb)_transparent] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--scrollbar-thumb)] md:p-4">
        {board.tasks.length === 0 ? (
          <div className="flex h-full min-h-64 flex-col items-center justify-center gap-1 text-center">
            <p className="text-sm font-medium">Nothing here yet</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              Create your first task to start moving work forward.
            </p>
            <Button size="sm" className="mt-2 h-8 gap-1.5" onClick={() => setCreatingStatus("TODO")}>
              <Plus className="h-3.5 w-3.5" /> New Task
            </Button>
          </div>
        ) : !anyVisible ? (
          <div className="flex h-full min-h-40 flex-col items-center justify-center gap-1 text-center">
            <p className="text-sm font-medium">No matching tasks</p>
            <p className="text-xs text-muted-foreground">Try a different search or filter.</p>
            <button
              type="button"
              className="mt-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
              onClick={() => {
                setQuery("");
                setPriorityFilter("ALL");
                setSort("MANUAL");
              }}
            >
              Clear filters
            </button>
          </div>
        ) : view === "BOARD" ? (
          <div className="flex h-full snap-x gap-3">
            {columns.map((col) => (
              <TaskColumn
                key={col.status}
                column={col}
                draggingId={board.draggingId}
                showProject={!projectId}
                subtasksOf={board.subtasksOf}
                onDropTask={(status, index) => {
                  if (!board.draggingId) return;
                  board.move(board.draggingId, status, filtersActive ? Number.MAX_SAFE_INTEGER : index);
                }}
                onAdd={(status) => setCreatingStatus(status)}
                onOpenTask={(task) => setDetailId(task.id)}
                onToggleDone={board.toggleDone}
                onCardDragStart={board.setDraggingId}
                onCardDragEnd={() => board.setDraggingId(null)}
              />
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6">
            {columns
              .filter((col) => col.tasks.length > 0)
              .map((col) => (
                <section key={col.status}>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-medium">
                    <span className={`h-1.5 w-1.5 rounded-full ${statusDot[col.status]}`} aria-hidden="true" />
                    {statusLabels[col.status]}
                    <span className="text-muted-foreground">· {col.tasks.length}</span>
                  </div>
                  <div className="space-y-1.5">
                    {col.tasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        subtasks={board.subtasksOf(task.id)}
                        showProject={!projectId}
                        onDragStart={() => {}}
                        onDragEnd={() => {}}
                        onToggle={() => board.toggleDone(task.id)}
                        onOpen={() => setDetailId(task.id)}
                      />
                    ))}
                  </div>
                </section>
              ))}
          </div>
        )}
      </div>

      <TaskDialog
        open={dialogOpen}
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
        parentTask={detailTask?.parentTaskId ? board.tasks.find((t) => t.id === detailTask.parentTaskId) ?? null : null}
        showProject={!projectId}
        projects={projects}
        onClose={() => setDetailId(null)}
        onMove={async (targetId) => {
          if (detailTask && await board.update(detailTask.id, { projectId: targetId })) setDetailId(null);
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
