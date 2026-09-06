export type TaskPriority = "high" | "med" | "low";

export interface TaskCardItem {
  title: string;
  priority: TaskPriority;
  project: string;
  assignee: string;
  due: string;
}

export interface TaskColumnItem {
  name: string;
  count: number;
  tasks: TaskCardItem[];
}
