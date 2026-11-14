import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Activity,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  BookOpenText,
  Bot,
  BrainCircuit,
  FolderKanban,
  Hammer,
  MessageSquare,
  MoreHorizontal,
  Plug,
  Rocket,
  Settings,
  Trash2,
} from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { healthMap } from "./ProjectBadges";
import type { ProjectRecord } from "../state/project-registry";
import { deriveProjectHealth } from "../state/project-signals";
import { ProjectProvider } from "../context/project-context";
import { removeProject, setArchived, writeFailureMessage } from "../state/project-registry";
import { useProjectChatCount } from "@/app/read-models";
import { deleteImpactText } from "../hooks/useProjectActions";

/** Frequently-used work surfaces. Configuration lives in the header ••• menu. */
export const PROJECT_SECTIONS = [
  { path: "", label: "Overview", Icon: FolderKanban },
  { path: "forge", label: "Forge", Icon: Hammer },
  { path: "workspace", label: "Workspace", Icon: MessageSquare },
  { path: "tasks", label: "Tasks", Icon: Activity },
  { path: "knowledge", label: "Knowledge", Icon: BookOpenText },
  { path: "memory", label: "Memory", Icon: BrainCircuit },
  { path: "agents", label: "Agents", Icon: Bot },
  { path: "activity", label: "Activity", Icon: Activity },
] as const;

function ProjectConfigMenu({ project }: { project: ProjectRecord }) {
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const chatCount = useProjectChatCount(project.id);
  const go = (section: string) =>
    navigate({ to: "/projects/$id/$section", params: { id: project.id, section } });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label={`${project.name} project configuration`}
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => go("settings")}>
            <Settings className="mr-2 h-3.5 w-3.5" />
            <span className="text-xs">Project Settings</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => go("integrations")}>
            <Plug className="mr-2 h-3.5 w-3.5" />
            <span className="text-xs">Integrations</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => go("deployments")}>
            <Rocket className="mr-2 h-3.5 w-3.5" />
            <span className="text-xs">Deployments</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={async () => {
              const next = !project.archived;
              const result = await setArchived(project.id, next);
              if (result.ok) toast(next ? `Archived ${project.name}` : `Restored ${project.name}`);
              else toast.error(writeFailureMessage(result.reason));
            }}
          >
            {project.archived ? (
              <ArchiveRestore className="mr-2 h-3.5 w-3.5" />
            ) : (
              <Archive className="mr-2 h-3.5 w-3.5" />
            )}
            <span className="text-xs">{project.archived ? "Unarchive" : "Archive"}</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="mr-2 h-3.5 w-3.5" />
            <span className="text-xs">Danger zone — Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {project.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the project from ArVO. Its name disappears from lists and search
              immediately and it will not come back on refresh.{" "}
              {deleteImpactText({
                tasks: project.tasks.length,
                documents: project.documents.length,
                memories: project.memories.length,
                agents: project.agents.length,
                chats: chatCount,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                const result = await removeProject(project.id);
                if (result.ok) {
                  toast.success(`Deleted ${project.name}`);
                  navigate({ to: "/projects" });
                } else {
                  toast.error(writeFailureMessage(result.reason));
                }
              }}
            >
              Delete project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function ProjectShell({
  project,
  active,
  children,
}: {
  project: ProjectRecord;
  active: string;
  children: ReactNode;
}) {
  // The record embeds its own board, so the verdict is assessed here rather than
  // read from the health string the project was created with.
  const health = deriveProjectHealth(project, {
    tasks: project.tasks,
    documents: project.documents,
    memories: project.memories,
    agents: project.agents,
  });
  const healthMeta = health ? healthMap[health] : null;
  // Two sections manage their own height — the tasks board and the workspace
  // screen — so they get the remaining viewport instead of growing the page.
  const fitScreen = active === "tasks" || active === "workspace";

  return (
    <ProjectProvider record={project}>
      <div className={fitScreen ? "flex h-full min-h-0 flex-col" : undefined}>
        <div className="shrink-0 border-b border-border px-4 pb-3 pt-4 sm:px-6">
          <Link
            to="/projects"
            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3 w-3" /> All projects
          </Link>
          <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="text-2xl shrink-0">{project.icon}</span>
              <div className="min-w-0">
                <h1 className="truncate text-lg sm:text-xl font-semibold tracking-tight">
                  {project.name}
                </h1>
                <p className="truncate text-xs text-muted-foreground">{project.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Badge variant="secondary" className="text-[10px] capitalize hidden sm:inline-flex">
                {project.status}
              </Badge>
              {healthMeta && (
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] ${healthMeta.bg} ${healthMeta.color}`}
                >
                  <healthMeta.Icon className="h-2.5 w-2.5" /> {healthMeta.label}
                </span>
              )}
              <ProjectConfigMenu project={project} />
            </div>
          </div>
          <nav
            aria-label={`${project.name} project navigation`}
            className="-mb-3 mt-4 flex gap-0.5 overflow-x-auto [scrollbar-width:thin] [scrollbar-color:var(--scrollbar-thumb)_transparent] [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--scrollbar-thumb)]"
          >
            {PROJECT_SECTIONS.map(({ path, label, Icon }) => (
              <Link
                key={label}
                to={path ? "/projects/$id/$section" : "/projects/$id"}
                params={path ? { id: project.id, section: path } : { id: project.id }}
                className={`group inline-flex h-9 shrink-0 items-center border-b-2 px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${
                  active === path
                    ? "border-primary text-foreground font-medium"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                }`}
                activeOptions={{ exact: true }}
              >
                <Icon
                  className={`mr-1.5 h-3 w-3 ${active === path ? "text-primary" : "group-hover:text-foreground"}`}
                />
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div
          key={active}
          className={`animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none ${fitScreen ? "min-h-0 flex-1 px-4 pb-3 pt-3 sm:px-6" : "px-4 py-5 sm:px-6"}`}
        >
          {children}
        </div>
      </div>
    </ProjectProvider>
  );
}
