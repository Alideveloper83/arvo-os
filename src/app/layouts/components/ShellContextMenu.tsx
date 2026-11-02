import type { ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { newProjectDraft, saveProject } from "@/domains/projects";
import { createConversation } from "@/domains/workspace";
import { readJSON, storageKeys } from "@/infrastructure/persistence";
import { OPEN_COMMAND_PALETTE_EVENT } from "@/app/command-palette/events";
import {
  FolderKanban, MessageSquare, Settings as SettingsIcon, Search, Command as CommandIcon,
} from "lucide-react";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut, ContextMenuTrigger,
} from "@/shared/ui/context-menu";

export function ShellContextMenu({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const openPalette = () => {
    window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT));
  };
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <main className="min-h-0 flex-1 min-w-0 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:var(--scrollbar-thumb)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--scrollbar-thumb)]">{children}</main>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <ContextMenuItem onSelect={() => {
          if (saveProject(newProjectDraft())) {
            toast.success("Project created");
            navigate({ to: "/projects" });
          } else {
            toast.error("Couldn't save — browser storage is full or blocked.");
          }
        }}>
          <FolderKanban className="mr-2 h-3.5 w-3.5" /> New project
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => {
          const created = createConversation({
            title: "New chat",
            model: readJSON(storageKeys.settings.defaultModel, "Claude Sonnet 4"),
          });
          if (created) {
            toast.success("New chat created");
            navigate({ to: "/workspace", hash: created.id });
          } else {
            toast.error("Couldn't save — browser storage is full or blocked.");
          }
        }}>
          <MessageSquare className="mr-2 h-3.5 w-3.5" /> New chat
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={openPalette}>
          <CommandIcon className="mr-2 h-3.5 w-3.5" /> Command palette
          <ContextMenuShortcut>⌘K</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onSelect={openPalette}>
          <Search className="mr-2 h-3.5 w-3.5" /> Search projects and chats
          <ContextMenuShortcut>⌘K</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={() => navigate({ to: "/settings" })}>
          <SettingsIcon className="mr-2 h-3.5 w-3.5" /> Settings
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
