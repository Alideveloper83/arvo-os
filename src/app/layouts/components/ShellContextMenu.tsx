import type { ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  FolderKanban, MessageSquare, Settings as SettingsIcon, Search, RefreshCw, Command as CommandIcon,
} from "lucide-react";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut, ContextMenuTrigger,
} from "@/shared/ui/context-menu";

export function ShellContextMenu({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const openPalette = () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
  };
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <main className="min-h-0 flex-1 min-w-0 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:var(--color-input)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--color-input)]">{children}</main>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <ContextMenuItem onSelect={() => { toast.success("Project created"); navigate({ to: "/projects" }); }}>
          <FolderKanban className="mr-2 h-3.5 w-3.5" /> New project
          <ContextMenuShortcut>⌘⇧P</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => { toast.success("New chat"); navigate({ to: "/workspace" }); }}>
          <MessageSquare className="mr-2 h-3.5 w-3.5" /> New chat
          <ContextMenuShortcut>⌘N</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={openPalette}>
          <CommandIcon className="mr-2 h-3.5 w-3.5" /> Command palette
          <ContextMenuShortcut>⌘K</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onSelect={openPalette}>
          <Search className="mr-2 h-3.5 w-3.5" /> Search everything
          <ContextMenuShortcut>⌘K</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => { toast("Refreshed"); }}>
          <RefreshCw className="mr-2 h-3.5 w-3.5" /> Refresh workspace
          <ContextMenuShortcut>⌘R</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={() => navigate({ to: "/settings" })}>
          <SettingsIcon className="mr-2 h-3.5 w-3.5" /> Settings
          <ContextMenuShortcut>⌘,</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
