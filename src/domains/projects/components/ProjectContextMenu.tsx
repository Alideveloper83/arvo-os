import {
  MoreHorizontal, FolderKanban, Edit3, Copy, Archive, Trash2, Pin, Hammer,
  MessageSquare, Smile, PinOff,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger,
} from "@/shared/ui/context-menu";
import type { Project } from "../types/project.types";
import type { ProjectActions } from "../hooks/useProjectActions";

export function ProjectMenuButton({ project, actions }: { project: Project; actions: ProjectActions }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); }}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
          aria-label={`${project.name} actions`}
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-48 z-50" onClick={(e) => e.stopPropagation()}>
        <ProjectMenuItems actions={actions} pinned={!!project.pinned} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ProjectMenuItems({ actions, pinned }: { actions: ProjectActions; pinned: boolean }) {
  const items: Array<[string, typeof FolderKanban, () => void]> = [
    ["Open", FolderKanban, actions.onOpen],
    ["Open Builder", Hammer, actions.onOpenBuilder],
    ["Open Workspace", MessageSquare, actions.onOpenWorkspace],
  ];
  const restBefore: Array<[string, typeof FolderKanban, () => void]> = [
    ["Rename", Edit3, actions.onRename],
    ["Change icon", Smile, actions.onChangeIcon],
    ["Duplicate", Copy, actions.onDuplicate],
    [pinned ? "Unpin" : "Pin", pinned ? PinOff : Pin, actions.onTogglePin],
    ["Archive", Archive, actions.onArchive],
  ];
  return (
    <>
      {items.map(([label, Icon, run]) => (
        <DropdownMenuItem key={label} onClick={run}>
          <Icon className="mr-2 h-3.5 w-3.5" /><span className="text-xs">{label}</span>
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      {restBefore.map(([label, Icon, run]) => (
        <DropdownMenuItem key={label} onClick={run}>
          <Icon className="mr-2 h-3.5 w-3.5" /><span className="text-xs">{label}</span>
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={actions.onDelete}>
        <Trash2 className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Delete</span>
      </DropdownMenuItem>
    </>
  );
}

export function ProjectContextMenu({ actions, pinned, children }: { actions: ProjectActions; pinned: boolean; children: React.ReactNode }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ContextMenuItem onClick={actions.onOpen}><FolderKanban className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Open</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onOpenBuilder}><Hammer className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Open Builder</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onOpenWorkspace}><MessageSquare className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Open Workspace</span></ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={actions.onRename}><Edit3 className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Rename</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onChangeIcon}><Smile className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Change icon</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onDuplicate}><Copy className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Duplicate</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onTogglePin}>{pinned ? <PinOff className="mr-2 h-3.5 w-3.5" /> : <Pin className="mr-2 h-3.5 w-3.5" />}<span className="text-xs">{pinned ? "Unpin" : "Pin"}</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onArchive}><Archive className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Archive</span></ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem className="text-destructive focus:text-destructive" onClick={actions.onDelete}>
          <Trash2 className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Delete</span>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
