import { Columns3, List, Plus, Search } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { priorityLabel } from "../data/task-config";
import { TASK_PRIORITIES, type TaskPriority } from "../types/task.types";

export type TaskPriorityFilter = "ALL" | TaskPriority;
export type TaskSortMode = "MANUAL" | "DUE" | "PRIORITY";
export type TaskView = "BOARD" | "LIST";

export function TaskToolbar({
  query,
  priorityFilter,
  sort,
  view,
  onQueryChange,
  onPriorityChange,
  onSortChange,
  onViewChange,
  onCreate,
}: {
  query: string;
  priorityFilter: TaskPriorityFilter;
  sort: TaskSortMode;
  view: TaskView;
  onQueryChange: (value: string) => void;
  onPriorityChange: (value: TaskPriorityFilter) => void;
  onSortChange: (value: TaskSortMode) => void;
  onViewChange: (value: TaskView) => void;
  onCreate: () => void;
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-4 py-3 md:px-6">
      <div className="mr-auto min-w-0">
        <h1 className="text-base font-semibold tracking-tight">Tasks</h1>
        <p className="text-xs text-muted-foreground">Plan, organize, and move work forward.</p>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search tasks"
          aria-label="Search tasks"
          className="h-8 w-36 pl-8 text-sm md:w-44"
        />
      </div>
      <Select
        value={priorityFilter}
        onValueChange={(value) => onPriorityChange(value as TaskPriorityFilter)}
      >
        <SelectTrigger
          className="h-8 w-auto min-w-[7.5rem] text-xs"
          aria-label="Filter by priority"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All priorities</SelectItem>
          {TASK_PRIORITIES.map((priority) => (
            <SelectItem key={priority} value={priority}>
              {priorityLabel[priority]} priority
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={sort} onValueChange={(value) => onSortChange(value as TaskSortMode)}>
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
          className={`h-8 w-8 rounded-br-none rounded-bl-none transition-colors duration-150 ${view === "BOARD" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
          onClick={() => onViewChange("BOARD")}
        >
          <Columns3 className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="List view"
          className={`h-8 w-8 rounded-tr-none rounded-tl-none transition-colors duration-150 ${view === "LIST" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
          onClick={() => onViewChange("LIST")}
        >
          <List className="h-3.5 w-3.5" />
        </Button>
      </div>
      <Button size="sm" className="h-8 gap-1.5" onClick={onCreate}>
        <Plus className="h-3.5 w-3.5" /> New Task
      </Button>
    </div>
  );
}
