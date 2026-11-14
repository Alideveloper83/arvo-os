import { Check, Folder, FolderOpen } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useAssignableProjects, useProjectDirectory } from "@/app/read-models";

/**
 * Which project this conversation belongs to. Global Workspace offers the choice,
 * because there the chat genuinely can move; a project's own Workspace shows the
 * scope as a fact, since the screen is already inside that project and no action
 * in it could take the chat out.
 *
 * The label and the menu read from two different lists on purpose. The label must
 * name the chat's current owner even when that owner is archived — the association
 * is history and stays readable. The menu may not offer it: an archived project is
 * not a destination a chat can be moved *to*.
 *
 * `surface` exists because the composer and the context panel render this same
 * control in one screen. Without it a screen reader hears two identical
 * "Project scope for this chat" buttons and cannot tell which region it is in.
 */
export function ProjectScopeSelect({
  scopeProjectId,
  fixed = false,
  surface = "composer",
  onSelect,
}: {
  scopeProjectId: string | undefined;
  fixed?: boolean;
  surface?: "composer" | "context";
  onSelect?: (projectId: string | undefined) => void;
}) {
  const directory = useProjectDirectory();
  const assignable = useAssignableProjects();
  const current = directory.find((p) => p.id === scopeProjectId);
  const label = current ? current.name : "Unassigned";

  if (fixed) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <Folder className="h-3 w-3 shrink-0" />
        Project scope: {label}
      </span>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={
            surface === "context"
              ? `Project scope in context panel: ${label}`
              : `Project scope for this chat: ${label}`
          }
          className="h-6 gap-1.5 px-2 text-[10px] font-normal text-muted-foreground hover:text-foreground"
        >
          {current ? (
            <Folder className="h-3 w-3 shrink-0" />
          ) : (
            <FolderOpen className="h-3 w-3 shrink-0" />
          )}
          <span className="max-w-[120px] truncate">{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>Project scope</DropdownMenuLabel>
        {assignable.map((p) => (
          <DropdownMenuItem key={p.id} onSelect={() => onSelect?.(p.id)}>
            <Folder className="h-3.5 w-3.5" />
            <span className="flex-1 truncate">{p.name}</span>
            {p.id === scopeProjectId && <Check className="h-3.5 w-3.5 text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onSelect?.(undefined)}>
          <FolderOpen className="h-3.5 w-3.5" />
          <span className="flex-1">Unassigned</span>
          {!scopeProjectId && <Check className="h-3.5 w-3.5 text-primary" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
