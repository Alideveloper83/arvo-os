import { MoreHorizontal, Pencil, Play, Pause, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { Agent } from "../types/agent.types";
import { agentIdentity } from "@/app/read-models/agent-identity";
import { timeAgo } from "../utils/format";
import { CapabilityChip, IdentityBlock, ScopeBadge, StatusChip } from "./AgentIdentity";

export interface AgentWorkload {
  open: number;
  done: number;
}

/**
 * The roster row: identity tile, role eyebrow, name + scope, one-line brief,
 * then capabilities and workload. Status is always dot + word; actions fade
 * in on hover/focus so the directory stays calm.
 */
export function AgentRow({ agent, workload, projectName, onOpen, onTogglePause, onEdit, onDelete }: {
  agent: Agent;
  workload: AgentWorkload;
  /** Project name shown as a scope badge; null for universal agents. */
  projectName: string | null;
  onOpen: (agent: Agent) => void;
  onTogglePause: (agent: Agent) => void;
  onEdit: (agent: Agent) => void;
  onDelete: (id: string) => void;
}) {
  const paused = agent.status === "paused";
  const running = agent.status === "active";

  return (
    <li className="group relative">
      <StatusChip status={agent.status} className="absolute right-3 top-3" />
      <button
        type="button"
        onClick={() => onOpen(agent)}
        aria-label={`${agent.name}, ${agent.role}: ${agent.status}`}
        className="w-full min-w-0 rounded-md py-3 pl-3 pr-20 text-left transition-all duration-200 hover:bg-accent/40 hover:translate-x-px motion-reduce:transition-none motion-reduce:hover:translate-x-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
      >
        <span className="flex items-start gap-3">
          <IdentityBlock agent={agent} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.14em]">
              <span className={agentIdentity(agent.role).accent}>{agent.role}</span>
              {agent.specialization && (
                <span className="text-muted-foreground normal-case tracking-normal font-normal"> · {agent.specialization}</span>
              )}
            </span>
            <span className="mt-1 flex min-w-0 items-center gap-2">
              <span className="line-clamp-1 text-[13.5px] font-medium leading-snug">{agent.name}</span>
              <ScopeBadge label={projectName ?? "Universal"} />
            </span>
            {agent.description && (
              <span className="mt-1 line-clamp-1 block break-words pr-14 text-[12px] leading-relaxed text-muted-foreground">
                {agent.description}
              </span>
            )}
            <span className="mt-2 flex min-w-0 items-center gap-1.5">
              <span className="hidden min-w-0 items-center gap-1.5 sm:flex">
                {agent.capabilities.slice(0, 3).map((c) => <CapabilityChip key={c} label={c} />)}
                {agent.capabilities.length > 3 && (
                  <span className="shrink-0 text-[9.5px] uppercase tracking-wider text-muted-foreground/70">
                    +{agent.capabilities.length - 3}
                  </span>
                )}
              </span>
              <span className="ml-auto shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground">
                {workload.open > 0 || workload.done > 0 ? (
                  <span className="tabular-nums">{workload.open} open · {workload.done} done</span>
                ) : (
                  "No tasks"
                )}
                <span aria-hidden="true" className="text-border"> · </span>
                <span className="normal-case tracking-normal">
                  {agent.lastActiveAt ? `Last active ${timeAgo(agent.lastActiveAt)}` : "Not started"}
                </span>
              </span>
            </span>
          </span>
        </span>
      </button>

      <span className="absolute bottom-1.5 right-1 flex items-center gap-0.5 opacity-0 transition-opacity duration-200 motion-reduce:transition-none focus-within:opacity-100 group-hover:opacity-100">
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7 text-muted-foreground transition-transform duration-150 hover:text-foreground active:scale-90 motion-reduce:active:scale-100"
          aria-label={running ? `Pause ${agent.name}` : `Activate ${agent.name}`}
          onClick={() => onTogglePause(agent)}
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-foreground" aria-label={`More actions for ${agent.name}`}>
              <MoreHorizontal className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem onClick={() => onEdit(agent)}>
              <Pencil className="mr-1.5 h-3 w-3" /> Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(agent.id)}>
              <Trash2 className="mr-1.5 h-3 w-3" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </span>
    </li>
  );
}
