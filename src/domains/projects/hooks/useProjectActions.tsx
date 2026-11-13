import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { useProjectChatCount } from "@/app/read-models";
import { ProjectEditDialog } from "../components/ProjectEditDialog";
import { duplicateProject, findRecord, removeProject, setArchived, togglePin, writeFailureMessage } from "../state/project-registry";
import type { Project } from "../types/project.types";

export type ProjectActions = {
  onOpen: () => void;
  onOpenBuilder: () => void;
  onOpenWorkspace: () => void;
  onRename: () => void;
  onChangeIcon: () => void;
  onDuplicate: () => void;
  onTogglePin: () => void;
  onArchive: () => void;
  onDelete: () => void;
  /**
   * Dialog elements owned by this hook (rename/icon editor + delete
   * confirmation). Each surface must render them exactly once — the
   * `ProjectContextMenu` wrapper does this for all card surfaces.
   */
  dialogs: ReactNode;
};

/**
 * Honest delete-impact summary: entity counts come from the live registry
 * record, chat count from the conversation registry. Nothing is destroyed
 * silently — kept data lands in the orphan bag, shows as "Unassigned" in the
 * global views, and can be moved into another project from there. Chats are
 * called out separately: they stay readable but cannot re-enter a project.
 */
export function deleteImpactText(counts: {
  tasks: number; documents: number; memories: number; agents: number; chats: number;
}): string {
  const entries: Array<[number, string]> = [
    [counts.tasks, "tasks"],
    [counts.documents, "knowledge items"],
    [counts.memories, "memories"],
    [counts.agents, "agents"],
  ];
  const parts = entries.filter(([n]) => n > 0).map(([n, label]) => `${n} ${label}`);
  if (!parts.length && !counts.chats) return "Nothing else is stored in this project.";
  const kept = parts.length
    ? `What's inside is kept, not destroyed: ${parts.join(", ")} become Unassigned — reachable from the global views, where you can move them into another project.`
    : "What's inside is kept, not destroyed.";
  return counts.chats
    ? `${kept} Its ${counts.chats} chat${counts.chats === 1 ? "" : "s"} stay readable in the Workspace, labelled Unassigned.`
    : kept;
}

export function useProjectActions(p: Project): ProjectActions {
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const record = findRecord(p.id);
  const chatCount = useProjectChatCount(p.id);

  const fail = (reason: Parameters<typeof writeFailureMessage>[0]) => toast.error(writeFailureMessage(reason));

  return {
    onOpen: () => navigate({ to: "/projects/$id", params: { id: p.id } }),
    onOpenBuilder: () => navigate({ to: "/projects/$id/$section", params: { id: p.id, section: "forge" } }),
    onOpenWorkspace: () => navigate({ to: "/projects/$id/$section", params: { id: p.id, section: "workspace" } }),
    onRename: () => setEditOpen(true),
    onChangeIcon: () => setEditOpen(true),
    onDuplicate: async () => {
      const result = await duplicateProject(p.id);
      if (result.ok) toast.success(`Duplicated as "${result.value.name}"`);
      else fail(result.reason);
    },
    onTogglePin: async () => {
      const result = await togglePin(p.id);
      if (result.ok) toast(p.pinned ? `Unpinned ${p.name}` : `Pinned ${p.name}`);
      else fail(result.reason);
    },
    onArchive: async () => {
      const next = !p.archived;
      const result = await setArchived(p.id, next);
      if (result.ok) toast(next ? `Archived ${p.name}` : `Restored ${p.name}`);
      else fail(result.reason);
    },
    onDelete: () => setConfirmOpen(true),
    dialogs: (
      <>
        <ProjectEditDialog project={p} open={editOpen} onOpenChange={setEditOpen} />
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {p.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                This will remove the project from ArVO. Its name disappears from
                lists and search immediately and it will not come back on
                refresh. {deleteImpactText({
                  tasks: record?.tasks.length ?? 0,
                  documents: record?.documents.length ?? 0,
                  memories: record?.memories.length ?? 0,
                  agents: record?.agents.length ?? 0,
                  chats: chatCount,
                })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={async () => {
                  const result = await removeProject(p.id);
                  if (result.ok) {
                    toast.success(`Deleted ${p.name}`);
                    navigate({ to: "/projects" });
                  } else {
                    fail(result.reason);
                  }
                }}
              >
                Delete project
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    ),
  };
}
