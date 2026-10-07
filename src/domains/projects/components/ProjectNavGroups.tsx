import { Link, type useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  FolderKanban,
  Pin,
  Edit3,
  Archive,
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
import { getProjects } from "../state/project-store";

/**
 * Projects-domain-owned navigation groups (Pinned/Recent/Archived) for the app
 * sidebar, including project data and the pin/rename/archive/delete actions.
 */
export function ProjectNavGroups({
  pathname,
  navigate,
}: {
  pathname: string;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const projects = getProjects();
  const pinned = projects.filter((p) => p.pinned && !p.archived);
  const recent = projects.filter((p) => !p.pinned && !p.archived);
  const archived = projects.filter((p) => p.archived);

  const renderItem = (p: (typeof projects)[number]) => {
    const active = pathname === `/projects/${p.id}` || pathname.startsWith(`/projects/${p.id}/`);
    return (
      <SidebarMenuItem key={p.id} className="group/proj relative">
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
            <DropdownMenuItem
              onClick={() => navigate({ to: "/projects/$id", params: { id: p.id } })}
            >
              <FolderKanban className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Open</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => toast(p.pinned ? `Unpinned ${p.name}` : `Pinned ${p.name}`)}
            >
              <Pin className="mr-2 h-3.5 w-3.5" />{" "}
              <span className="text-xs">{p.pinned ? "Unpin" : "Pin"}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => toast(`Rename ${p.name}`)}>
              <Edit3 className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Rename</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => toast(`Archived ${p.name}`)}>
              <Archive className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Archive</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => toast.error(`Deleted ${p.name}`)}
            >
              <Trash2 className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Delete</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  };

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
