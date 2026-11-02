import { FolderKanban } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { cn } from "@/shared/utils/cn";

/**
 * Reassignment control for an item that has no live project — the orphan left
 * behind when its project was deleted. The caller owns the store write; this
 * component only says which projects exist and which one was picked.
 */
export function MoveToProjectMenu({ projects, itemName, onMove, className }: {
  projects: readonly { id: string; name: string }[];
  itemName: string;
  onMove: (projectId: string) => void;
  className?: string;
}) {
  if (projects.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          variant="ghost"
          aria-label={`Move ${itemName} to a project`}
          className={cn("h-6 shrink-0 px-1.5 text-[10.5px] text-muted-foreground hover:text-foreground", className)}
        >
          Move
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-[10px] font-normal uppercase tracking-wider text-muted-foreground">
          Move to project
        </DropdownMenuLabel>
        {projects.map((p) => (
          <DropdownMenuItem key={p.id} onClick={() => onMove(p.id)}>
            <FolderKanban className="mr-1.5 h-3 w-3 shrink-0" />
            <span className="truncate">{p.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
