import {
  MoreHorizontal, FolderKanban, Edit3, Copy, Archive, Trash2, Pin, Hammer,
  MessageSquare, Smile, PinOff, ArchiveRestore,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuLabel,
  ContextMenuSeparator, ContextMenuTrigger,
} from "@/shared/ui/context-menu";
import type { Project } from "../types/project.types";
import type { ProjectActions } from "../hooks/useProjectActions";

type MenuEntry = {
  label: string;
  icon: typeof FolderKanban;
  run: () => void;
  destructive?: boolean;
};

function menuSections(project: Project, actions: ProjectActions): Array<{ title: string; entries: MenuEntry[] }> {
  const pinned = !!project.pinned;
  const archived = !!project.archived;
  return [
    {
      title: "Navigation",
      entries: [
        { label: "Open", icon: FolderKanban, run: actions.onOpen },
        { label: "Open Forge", icon: Hammer, run: actions.onOpenBuilder },
        { label: "Open Workspace", icon: MessageSquare, run: actions.onOpenWorkspace },
      ],
    },
    {
      title: "Edit",
      entries: [
        { label: "Rename", icon: Edit3, run: actions.onRename },
        { label: "Change icon", icon: Smile, run: actions.onChangeIcon },
      ],
    },
    {
      title: "Organization",
      entries: [
        { label: pinned ? "Unpin" : "Pin", icon: pinned ? PinOff : Pin, run: actions.onTogglePin },
        { label: "Duplicate", icon: Copy, run: actions.onDuplicate },
        { label: archived ? "Unarchive" : "Archive", icon: archived ? ArchiveRestore : Archive, run: actions.onArchive },
      ],
    },
    {
      title: "Danger Zone",
      entries: [{ label: "Delete", icon: Trash2, run: actions.onDelete, destructive: true }],
    },
  ];
}

const groupLabelClass = "text-[10px] uppercase tracking-wider text-muted-foreground/70 font-medium";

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
      <DropdownMenuContent align="end" sideOffset={4} className="w-52 z-50" onClick={(e) => e.stopPropagation()}>
        {menuSections(project, actions).map((section, i) => (
          <div key={section.title} className={i > 0 ? "mt-1.5" : undefined}>
            <DropdownMenuLabel className={groupLabelClass}>{section.title}</DropdownMenuLabel>
            {section.entries.map((entry) => (
              <DropdownMenuItem
                key={entry.label}
                className={entry.destructive ? "text-destructive focus:text-destructive" : undefined}
                onClick={entry.run}
              >
                <entry.icon className="mr-2 h-3.5 w-3.5" /><span className="text-xs">{entry.label}</span>
              </DropdownMenuItem>
            ))}
            {i < 3 && <DropdownMenuSeparator className={i === 2 ? "mt-1.5" : undefined} />}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ProjectContextMenu({ actions, project, children }: { actions: ProjectActions; project: Project; children: React.ReactNode }) {
  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
        <ContextMenuContent className="w-52">
          {menuSections(project, actions).map((section, i) => (
            <div key={section.title} className={i > 0 ? "mt-1.5" : undefined}>
              <ContextMenuLabel className={groupLabelClass}>{section.title}</ContextMenuLabel>
              {section.entries.map((entry) => (
                <ContextMenuItem
                  key={entry.label}
                  className={entry.destructive ? "text-destructive focus:text-destructive" : undefined}
                  onClick={entry.run}
                >
                  <entry.icon className="mr-2 h-3.5 w-3.5" /><span className="text-xs">{entry.label}</span>
                </ContextMenuItem>
              ))}
              {i < 3 && <ContextMenuSeparator className={i === 2 ? "mt-1.5" : undefined} />}
            </div>
          ))}
        </ContextMenuContent>
      </ContextMenu>
      {actions.dialogs}
    </>
  );
}
