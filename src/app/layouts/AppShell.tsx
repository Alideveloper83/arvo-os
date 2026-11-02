import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { getRegistry, subscribeRegistry } from "@/domains/projects";
import { addTaskCompletion } from "@/domains/notifications";
import { SidebarProvider } from "@/shared/ui/sidebar";
import { CommandPalette } from "@/app/command-palette";
import { AppSidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { ShellContextMenu } from "./components/ShellContextMenu";

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    const snapshot = () => {
      const registry = getRegistry();
      return new Map([...registry.projects.flatMap((p) => p.tasks), ...registry.orphans.tasks].map((task) => [task.id, task]));
    };
    let previous = snapshot();
    return subscribeRegistry((local) => {
      const next = snapshot();
      const before = previous;
      previous = next;
      // An adopted document (another tab's write, or a conflict retry) already
      // announced its transitions where they happened; rebasing here is enough.
      if (!local) return;
      for (const task of next.values()) {
        const old = before.get(task.id);
        if (!old || old.status === "DONE" || task.status !== "DONE" || !task.completedAt) continue;
        if (!addTaskCompletion({ taskId: task.id, title: task.title, projectId: task.projectId, completedAt: task.completedAt })) {
          toast.error("Task saved, but its notification couldn't be saved — browser storage is full or blocked.");
        }
      }
    });
  }, []);

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex h-dvh min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <TopBar />
          <ShellContextMenu>{children}</ShellContextMenu>
        </div>
        <CommandPalette />
      </div>
    </SidebarProvider>
  );
}
