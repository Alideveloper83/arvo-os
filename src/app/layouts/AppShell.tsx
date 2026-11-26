import { useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { getRegistry, subscribeRegistry } from "@/domains/projects";
import { addTaskCompletion } from "@/domains/notifications";
import { SidebarProvider } from "@/shared/ui/sidebar";
import { DeferredCommandPalette } from "@/app/command-palette/DeferredCommandPalette";
import { AppSidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { ShellContextMenu } from "./components/ShellContextMenu";
import { RegistryGate, useRegistryStatus } from "./components/RegistryGate";
import { useAuthSession } from "@/infrastructure/auth";
import { safeAuthDestination } from "@/infrastructure/auth/auth-redirect";
import { AppShellSkeleton } from "./components/AppShellSkeleton";

export function AppShell({ children }: { children: ReactNode }) {
  const authSession = useAuthSession();
  const navigate = useNavigate();
  const status = useRegistryStatus();
  useEffect(() => {
    if (authSession.status !== "signed-out" || authSession.error) return;
    const next = safeAuthDestination(`${window.location.pathname}${window.location.search}`);
    navigate({ to: "/login", search: { next } });
  }, [authSession.error, authSession.status, navigate]);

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

  if (authSession.status === "loading") return <SessionLoading />;
  if (authSession.error && !authSession.session) {
    return <SessionError message={authSession.error.message} />;
  }
  // Signing out is an explicit transition, not a new restoration attempt.
  // Keep protected content unmounted while Supabase confirms the operation,
  // but do not show the initial-session message.
  if (authSession.status === "signing-out") return <SessionTransition />;
  if (authSession.status === "signed-out") return null;
  // The gate replaces the whole shell until the authoritative registry is ready,
  // so no sidebar/palette/domain writer can fire against unresolved storage.
  if (status.phase !== "ready") return <RegistryGate status={status} />;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex h-dvh min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <TopBar />
          <ShellContextMenu>{children}</ShellContextMenu>
        </div>
        <DeferredCommandPalette />
      </div>
    </SidebarProvider>
  );
}

function SessionLoading() { return <AppShellSkeleton />; }

function SessionTransition() {
  return <div className="min-h-screen bg-background" aria-busy="true" />;
}

function SessionError({ message }: { message: string }) {
  return <div className="grid min-h-screen place-items-center bg-background px-6 text-center"><div><h1 className="text-lg font-semibold">Session unavailable</h1><p className="mt-2 max-w-md text-sm text-muted-foreground">{message}</p></div></div>;
}
