import type { ReactNode } from "react";
import { SidebarProvider } from "@/shared/ui/sidebar";
import { CommandPalette } from "@/shared/command-palette";
import { AppSidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { ShellContextMenu } from "./components/ShellContextMenu";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex flex-1 flex-col min-w-0">
          <TopBar />
          <ShellContextMenu>{children}</ShellContextMenu>
        </div>
        <CommandPalette />
      </div>
    </SidebarProvider>
  );
}
