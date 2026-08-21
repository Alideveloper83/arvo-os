import { Bot } from "lucide-react";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";

export function AssistantThread() {
  return (
    <div className="space-y-5 pt-4">
      <div className="flex gap-3">
        <Avatar className="h-7 w-7 shrink-0"><AvatarFallback className="text-[10px] bg-muted">AK</AvatarFallback></Avatar>
        <div className="flex-1 pt-1">
          <p className="text-sm">Summarize what I worked on this week.</p>
        </div>
      </div>
      <div className="flex gap-3">
        <div className="h-7 w-7 shrink-0 grid place-items-center rounded-full bg-gradient-to-br from-primary to-primary/40">
          <Bot className="h-3.5 w-3.5 text-primary-foreground" />
        </div>
        <div className="flex-1 pt-1 space-y-2">
          <p className="text-sm leading-relaxed">
            This week you shipped <span className="font-medium">17 tasks</span> across <span className="font-medium">4 projects</span>.
            Major wins: the Arvo landing v2 hero, agent retry logic, and the knowledge embeddings pipeline.
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Badge variant="outline" className="text-[10px]">17 tasks done</Badge>
            <Badge variant="outline" className="text-[10px]">4 projects</Badge>
            <Badge variant="outline" className="text-[10px]">26h focus</Badge>
          </div>
        </div>
      </div>
    </div>
  );
}
