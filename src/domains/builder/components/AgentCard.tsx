import { Badge } from "@/shared/ui/badge";
import { Progress } from "@/shared/ui/progress";
import { cn } from "@/shared/utils/cn";
import { Loader2 } from "lucide-react";
import { agentTone } from "../data/agents.mock";
import type { Agent } from "../types/agent.types";

export function AgentCard({ agent }: { agent: Agent }) {
  const isLive = agent.status === "working" || agent.status === "thinking";
  return (
    <div className="bg-card p-3.5 hover:bg-accent/10 transition-colors">
      <div className="flex items-start gap-2.5">
        <div className={cn(
          "grid h-8 w-8 place-items-center rounded-lg shrink-0",
          isLive ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
        )}>
          <agent.icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-[13px] font-medium truncate">{agent.name}</p>
            <span className="font-mono text-[9px] text-muted-foreground">{agent.role}</span>
          </div>
          <p className="text-[11px] text-muted-foreground truncate mt-0.5">{agent.objective}</p>
        </div>
        <Badge variant="outline" className={cn("text-[9px] h-4 px-1.5 capitalize shrink-0", agentTone[agent.status])}>
          {agent.status === "working" && <Loader2 className="h-2 w-2 animate-spin mr-0.5" />}
          {agent.status}
        </Badge>
      </div>
      <div className="mt-2.5 pl-10">
        <p className="text-[11px] text-foreground/70 truncate">{agent.task}</p>
        {agent.progress > 0 && agent.progress < 100 && (
          <Progress value={agent.progress} className="h-0.5 mt-1.5" />
        )}
      </div>
    </div>
  );
}
