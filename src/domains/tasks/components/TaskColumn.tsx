import { Plus } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { TaskCard } from "./TaskCard";
import type { TaskColumnItem } from "../types/task.types";

export function TaskColumn({ column }: { column: TaskColumnItem }) {
  return (
    <div className="w-72 flex flex-col rounded-xl border border-border bg-muted/20">
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-medium uppercase tracking-wider">{column.name}</h3>
          <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">{column.count}</Badge>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6"><Plus className="h-3 w-3" /></Button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {column.tasks.map((t, i) => (
          <TaskCard key={i} task={t} />
        ))}
      </div>
    </div>
  );
}
