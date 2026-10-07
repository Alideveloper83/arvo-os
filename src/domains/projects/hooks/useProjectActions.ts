import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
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
};

export function useProjectActions(p: Project, onDelete?: () => void): ProjectActions {
  const navigate = useNavigate();
  return {
    onOpen: () => navigate({ to: "/projects/$id", params: { id: p.id } }),
    onOpenBuilder: () => { navigate({ to: "/projects/$id/$section", params: { id: p.id, section: "forge" } }); },
    onOpenWorkspace: () => { navigate({ to: "/projects/$id/$section", params: { id: p.id, section: "workspace" } }); },
    onRename: () => toast(`Rename ${p.name}`),
    onChangeIcon: () => toast(`Change icon for ${p.name}`),
    onDuplicate: () => toast.success(`Duplicated ${p.name}`),
    onTogglePin: () => toast(p.pinned ? `Unpinned ${p.name}` : `Pinned ${p.name}`),
    onArchive: () => toast(`Archived ${p.name}`),
    onDelete: () => { onDelete?.(); toast.error(`Deleted ${p.name}`); },
  };
}
