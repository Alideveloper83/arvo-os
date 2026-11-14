import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Calendar } from "@/shared/ui/calendar";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/shared/ui/popover";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { priorityLabel, statusLabels } from "../data/task-config";
import { fromISODate, formatDueLong, toISODate } from "../utils/date";
import {
  TASK_PRIORITIES, TASK_STATUSES,
  type Task, type TaskDraft, type TaskPriority, type TaskStatus,
} from "../types/task.types";

const NONE = "none";

export function TaskDialog({ open, task, defaultStatus, lockedProjectId, projects, candidateParents, onSubmit, onDelete, onOpenChange }: {
  open: boolean;
  /** null → create mode. */
  task: Task | null;
  defaultStatus: TaskStatus;
  /** Set when the screen is project-scoped; the project field is then fixed. */
  lockedProjectId?: string;
  projects: { id: string; name: string }[];
  candidateParents: Task[];
  onSubmit: (draft: TaskDraft) => void;
  onDelete: (id: string) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [parentTaskId, setParentTaskId] = useState(NONE);

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setProjectId(task?.projectId ?? lockedProjectId ?? projects[0]?.id ?? "");
    setStatus(task?.status ?? defaultStatus);
    setPriority(task?.priority ?? "MEDIUM");
    setAssigneeId(task?.assigneeId ?? "");
    setDueDate(task?.dueDate ?? "");
    setCalendarMonth((task?.dueDate ? fromISODate(task.dueDate) : null) ?? new Date());
    setCalendarOpen(false);
    setParentTaskId(task?.parentTaskId ?? NONE);
  }, [open, task, defaultStatus, lockedProjectId, projects]);

  const parentOptions = candidateParents.filter(
    (t) => !t.parentTaskId && t.projectId === projectId && t.id !== task?.id,
  );

  const submit = () => {
    if (!title.trim() || !projectId) return;
    onSubmit({
      projectId,
      title,
      description,
      status,
      priority,
      assigneeId,
      dueDate,
      parentTaskId: parentTaskId === NONE ? undefined : parentTaskId,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">{task ? "Edit Task" : "New Task"}</DialogTitle>
          <DialogDescription className="sr-only">Task details</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="task-title" className="text-xs">Title</Label>
            <Input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be done?" className="h-8 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="task-desc" className="text-xs">Description</Label>
            <Textarea id="task-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="text-sm" />
          </div>
          {!lockedProjectId && (
            <div className="space-y-1.5">
              <Label className="text-xs">Project</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Project" /></SelectTrigger>
                <SelectContent>
                  {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TASK_STATUSES.map((s) => <SelectItem key={s} value={s}>{statusLabels[s]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TASK_PRIORITIES.map((p) => <SelectItem key={p} value={p}>{priorityLabel[p]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Due date</Label>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={`h-8 w-full justify-start text-sm font-normal ${dueDate ? "" : "text-muted-foreground"}`}
                  >
                    <CalendarDays className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                    {dueDate ? formatDueLong(dueDate) : "Pick date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-0">
                  <Calendar
                    mode="single"
                    className="rounded-md"
                    selected={dueDate ? fromISODate(dueDate) ?? undefined : undefined}
                    defaultMonth={dueDate ? fromISODate(dueDate) ?? undefined : new Date()}
                    month={calendarMonth}
                    onMonthChange={setCalendarMonth}
                    numberOfMonths={1}
                    onSelect={(day) => {
                      if (!day) return;
                      setDueDate(toISODate(day));
                      setCalendarMonth(day);
                      setCalendarOpen(false);
                    }}
                  />
                  <div className="flex items-center gap-1 border-t border-border/60 p-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        const now = new Date();
                        setDueDate(toISODate(now));
                        setCalendarMonth(now);
                        setCalendarOpen(false);
                      }}
                    >
                      Today
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        const now = new Date();
                        const tmr = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
                        setDueDate(toISODate(tmr));
                        setCalendarMonth(tmr);
                        setCalendarOpen(false);
                      }}
                    >
                      Tomorrow
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="ml-auto h-7 px-2 text-xs text-muted-foreground"
                      onClick={() => setDueDate("")}
                    >
                      Clear
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-assignee" className="text-xs">
                Assignee <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input id="task-assignee" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} maxLength={3} placeholder="Unassigned" className="h-8 text-sm" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Parent task (subtask of)</Label>
            <Select value={parentTaskId} onValueChange={setParentTaskId}>
              <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>No parent</SelectItem>
                {parentOptions.map((t) => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter className="mt-2 gap-2 border-t border-border/60 pt-4 sm:justify-between">
          {task ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onDelete(task.id)}
            >
              Delete task
            </Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button size="sm" onClick={submit} disabled={!title.trim()}>
              {task ? "Save Task" : "Create Task"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
