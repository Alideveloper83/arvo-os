import { Archive, ArchiveRestore, Edit3, Files, Link2, Pin, PinOff, Trash2 } from "lucide-react";
import type { Conversation } from "../types/workspace.types";

export type RowActionHandlers = {
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onCopyLink: (id: string) => void;
};

export type RowAction = {
  key: string;
  label: string;
  icon: typeof Pin;
  danger?: boolean;
  separatorBefore?: boolean;
  run: () => void;
};

/**
 * The one action list for a chat row: the kebab and the right-click menu both render this
 * array, so a keyboard user and a pointer user are offered the same six things and the two
 * surfaces cannot drift apart. It lives here rather than beside the menu component because a
 * file that exports a function and a component loses Fast Refresh.
 */
export function rowActions(c: Conversation, a: RowActionHandlers): RowAction[] {
  return [
    { key: "rename", label: "Rename", icon: Edit3, run: () => a.onRename(c.id) },
    { key: "duplicate", label: "Duplicate", icon: Files, run: () => a.onDuplicate(c.id) },
    c.pinned
      ? { key: "pin", label: "Unpin", icon: PinOff, run: () => a.onTogglePin(c.id) }
      : { key: "pin", label: "Pin", icon: Pin, run: () => a.onTogglePin(c.id) },
    {
      key: "link",
      label: "Copy link",
      icon: Link2,
      separatorBefore: true,
      run: () => a.onCopyLink(c.id),
    },
    c.archived
      ? { key: "archive", label: "Unarchive", icon: ArchiveRestore, run: () => a.onArchive(c.id) }
      : { key: "archive", label: "Archive", icon: Archive, run: () => a.onArchive(c.id) },
    {
      key: "delete",
      label: "Delete",
      icon: Trash2,
      danger: true,
      separatorBefore: true,
      run: () => a.onDelete(c.id),
    },
  ];
}
