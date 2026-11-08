import { Check, Folder, FolderOpen, Sparkles } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

/**
 * Which project the chat this composer is about to create will belong to.
 *
 * Three states, one control: nothing chosen, a project the prompt earned by
 * matching the routing rule (said out loud as a suggestion, never as a decision),
 * and a project the user picked. The caller owns the state — this only says which
 * projects may be assigned to and reports the choice — because a suggestion that
 * outlived the draft it came from would be a hidden assignment.
 */
export function HomeProjectScope({
  projects,
  projectId,
  suggested = false,
  onSelect,
}: {
  projects: readonly { id: string; name: string }[];
  projectId: string | undefined;
  suggested?: boolean;
  onSelect: (projectId: string | undefined) => void;
}) {
  const current = projects.find((p) => p.id === projectId);
  const label = current?.name ?? "Unassigned";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-suggested={suggested ? "true" : undefined}
          aria-label={`${suggested ? "Suggested project" : "Project"} for this chat: ${label}`}
          className="h-8 max-w-[240px] gap-1.5 px-2 text-[11px] font-normal text-muted-foreground hover:text-foreground"
        >
          {suggested ? (
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
          ) : current ? (
            <Folder className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <FolderOpen className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="truncate">{suggested ? `Suggested: ${label}` : label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel>Project for this chat</DropdownMenuLabel>
        {projects.map((p) => (
          <DropdownMenuItem key={p.id} onSelect={() => onSelect(p.id)}>
            <Folder className="h-3.5 w-3.5" />
            <span className="flex-1 truncate">{p.name}</span>
            {p.id === projectId && !suggested && <Check className="h-3.5 w-3.5 text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onSelect(undefined)}>
          <FolderOpen className="h-3.5 w-3.5" />
          <span className="flex-1">Unassigned</span>
          {!projectId && <Check className="h-3.5 w-3.5 text-primary" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
