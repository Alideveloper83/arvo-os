import { Link, type useNavigate } from "@tanstack/react-router";
import {
  FolderKanban,
  Pin,
  Edit3,
  Archive,
  ArchiveRestore,
  MoreHorizontal,
  Trash2,
  ChevronDown,
} from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/shared/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/shared/ui/dropdown-menu";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
import { useProjectActions } from "../hooks/useProjectActions";
import { useProjects } from "../hooks/useProjects";
import type { Project } from "../types/project.types";

/**
 * Projects-domain-owned navigation groups (Pinned/Recent/Archived) for the app
 * sidebar. Reads the reactive project registry and shares the same real,
 * persisted actions as the card surfaces via `useProjectActions`.
 */
export function ProjectNavGroups({
  pathname,
  navigate,
}: {
  pathname: string;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const projects = useProjects();
  const pinned = projects.filter((p) => p.pinned && !p.archived);
  const recent = projects.filter((p) => !p.pinned && !p.archived);
  const archived = projects.filter((p) => p.archived);

  const renderItem = (p: Project) => (
    <NavProjectItem key={p.id} project={p} pathname={pathname} navigate={navigate} />
  );

  return (
    <>
      <div className="my-1 h-px bg-sidebar-border" />
      {pinned.length > 0 && (
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1">
            <Pin className="h-2.5 w-2.5" /> Pinned
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{pinned.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      )}
      {recent.length > 0 && (
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/70">
            Recent
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{recent.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      )}
      {archived.length > 0 && (
        <Collapsible>
          <SidebarGroup>
            <CollapsibleTrigger className="w-full text-left">
              <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1 cursor-pointer hover:text-muted-foreground">
                <Archive className="h-2.5 w-2.5" /> Archived
                <span className="ml-1 font-mono">({archived.length})</span>
                <ChevronDown className="ml-auto h-3 w-3" />
              </SidebarGroupLabel>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>{archived.map(renderItem)}</SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>
      )}
    </>
  );
}

function NavProjectItem({
  project: p,
  pathname,
  navigate,
}: {
  project: Project;
  pathname: string;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const actions = useProjectActions(p);
  const active = pathname === `/projects/${p.id}` || pathname.startsWith(`/projects/${p.id}/`);
  return (
    <SidebarMenuItem className="group/proj relative">
      <SidebarMenuButton asChild tooltip={p.name} isActive={active}>
        <Link to="/projects/$id" params={{ id: p.id }} className="gap-2.5 pr-7">
          <span className="text-xs">{p.icon}</span>
          <span className="truncate">{p.name}</span>
        </Link>
      </SidebarMenuButton>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            onClick={(e) => e.stopPropagation()}
            className="absolute right-1 top-1/2 -translate-y-1/2 grid h-5 w-5 place-items-center rounded opacity-0 group-hover/proj:opacity-100 hover:bg-sidebar-accent"
            aria-label={`${p.name} actions`}
          >
            <MoreHorizontal className="h-3 w-3" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem onClick={() => navigate({ to: "/projects/$id", params: { id: p.id } })}>
            <FolderKanban className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Open</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={actions.onTogglePin}>
            <Pin className="mr-2 h-3.5 w-3.5" />{" "}
            <span className="text-xs">{p.pinned ? "Unpin" : "Pin"}</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={actions.onRename}>
            <Edit3 className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Rename</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={actions.onArchive}>
            {p.archived ? (
              <ArchiveRestore className="mr-2 h-3.5 w-3.5" />
            ) : (
              <Archive className="mr-2 h-3.5 w-3.5" />
            )}{" "}
            <span className="text-xs">{p.archived ? "Unarchive" : "Archive"}</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={actions.onDelete}
          >
            <Trash2 className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {actions.dialogs}
    </SidebarMenuItem>
  );
}
