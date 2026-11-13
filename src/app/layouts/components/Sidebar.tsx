import { useRouterState, useNavigate } from "@tanstack/react-router";
import { Plus, ChevronDown, FolderKanban, Settings as SettingsIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Sidebar as SidebarRoot, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter, useSidebar,
} from "@/shared/ui/sidebar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { XosLogo } from "@/shared/components/xos-logo";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator,
} from "@/shared/ui/dropdown-menu";
import { Link } from "@tanstack/react-router";
import { newProjectDraft, saveProject, writeFailureMessage } from "@/domains/projects";
import type { Project } from "@/domains/projects";
import { SidebarNav } from "./SidebarNav";
import { ProjectGroups } from "./ProjectGroups";
import { ProfileMenu } from "./ProfileMenu";

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const navigate = useNavigate();

  return (
    <SidebarRoot collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="px-3 pt-3 pb-2">
        {!collapsed ? (
          <div className="flex items-center justify-between">
            <XosLogo />
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-mono">v1.0</Badge>
          </div>
        ) : (
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-primary/40">
            <span className="text-[11px] font-bold text-primary-foreground">A</span>
          </div>
        )}
      </SidebarHeader>

      <SidebarContent className="px-2">
        <div className="px-1 pb-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="h-8 w-full gap-1.5 justify-between text-xs">
                <span className="flex items-center gap-1.5"><Plus className="h-3.5 w-3.5" /> {!collapsed && "New"}</span>
                {!collapsed && <ChevronDown className="h-3 w-3 opacity-70" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Create</DropdownMenuLabel>
              <DropdownMenuItem
                onClick={async () => {
                  const project = newProjectDraft();
                  const result = await saveProject(project);
                  if (result.ok) {
                    toast.success("Project created");
                    navigate({ to: "/projects" });
                  } else {
                    toast.error(writeFailureMessage(result.reason));
                  }
                }}
              >
                <FolderKanban className="mr-2 h-4 w-4" /> <span className="text-xs">New project</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[10px] text-muted-foreground font-normal">
                More actions in <kbd className="font-mono">⌘K</kbd>
              </DropdownMenuLabel>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <SidebarNav pathname={pathname} collapsed={collapsed} />

        {!collapsed && <ProjectGroups pathname={pathname} navigate={navigate} />}

        <div className="my-1 h-px bg-sidebar-border" />
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Settings" isActive={pathname === "/settings"}>
                  <Link to="/settings" className="gap-2.5">
                    <SettingsIcon className="h-4 w-4" />
                    <span>Settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        <ProfileMenu collapsed={collapsed} />
      </SidebarFooter>
    </SidebarRoot>
  );
}
