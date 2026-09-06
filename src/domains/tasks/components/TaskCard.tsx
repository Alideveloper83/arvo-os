import { Calendar, Flag } from "lucide-react";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Checkbox } from "@/shared/ui/checkbox";
import { priorityColor } from "../data/tasks.mock";
import type { TaskCardItem } from "../types/task.types";

export function TaskCard({ task }: { task: TaskCardItem }) {
  return (
    <div className="group rounded-lg border border-border bg-card p-3 hover:border-foreground/20 hover:shadow-card transition-all cursor-grab">
      <div className="flex items-start gap-2">
        <Checkbox className="mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm leading-snug">{task.title}</p>
          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
            <Badge variant="outline" className="h-4 px-1.5 text-[10px] font-normal">{task.project}</Badge>
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Calendar className="h-2.5 w-2.5" />{task.due}
            </span>
          </div>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between">
        <Flag className={`h-3 w-3 ${priorityColor[task.priority]}`} />
        <Avatar className="h-5 w-5"><AvatarFallback className="text-[9px] bg-muted">{task.assignee}</AvatarFallback></Avatar>
      </div>
    </div>
  );
}
