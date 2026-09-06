import { Plus } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { taskColumns } from "../data/tasks.mock";
import { TaskColumn } from "./TaskColumn";

export function TasksScreen() {
  return (
    <div className="flex flex-col h-[calc(100vh-3rem)]">
      <PageHeader
        title="Tasks"
        description="Drag to reorder · ⌘N to create"
        actions={<Button size="sm" className="h-8 gap-1.5"><Plus className="h-3.5 w-3.5" /> New task</Button>}
      />
      <div className="flex-1 overflow-x-auto p-6">
        <div className="flex gap-3 min-w-max h-full">
          {taskColumns.map((col) => (
            <TaskColumn key={col.name} column={col} />
          ))}
        </div>
      </div>
    </div>
  );
}
