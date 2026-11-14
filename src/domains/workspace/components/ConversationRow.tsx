import type { ComponentPropsWithoutRef } from "react";
import { Pin } from "lucide-react";
import { formatConversationTime } from "../utils/workspace.utils";
import { ConversationRowMenu } from "./ConversationRowMenu";
import type { RowActionHandlers } from "./ConversationRowActions";
import type { Conversation } from "../types/workspace.types";

type Props = {
  conversation: Conversation;
  isActive: boolean;
  pinnedLook?: boolean;
  projectLabel?: string;
  onSelect: (id: string) => void;
} & RowActionHandlers &
  Omit<ComponentPropsWithoutRef<"div">, "onSelect">;

/**
 * One chat in the rail. The row is a real button, so Tab reaches it and Enter opens
 * it; its actions live in a sibling kebab button rather than inside it, because a
 * button may not contain another. Anything the caller passes that is not one of the
 * named props — the right-click trigger's handlers — goes on the outer element, so
 * the context menu opens on the row instead of dying in this signature.
 */
export function ConversationRow({
  conversation: c,
  isActive,
  pinnedLook,
  projectLabel,
  onSelect,
  onRename,
  onDelete,
  onTogglePin,
  onDuplicate,
  onArchive,
  onCopyLink,
  ...trigger
}: Props) {
  const actions: RowActionHandlers = {
    onRename,
    onDelete,
    onTogglePin,
    onDuplicate,
    onArchive,
    onCopyLink,
  };
  return (
    <div
      {...trigger}
      className={`group relative rounded-lg transition-colors duration-150 ${
        isActive ? "bg-primary/10 shadow-sm" : "hover:bg-accent/60"
      } ${trigger.className ?? ""}`}
    >
      {isActive && (
        <span
          className="absolute left-0 top-2.5 bottom-2.5 w-0.5 rounded-r bg-primary"
          aria-hidden
        />
      )}
      <button
        type="button"
        onClick={() => onSelect(c.id)}
        aria-current={isActive ? "true" : undefined}
        className="block w-full rounded-lg px-2.5 py-2 pr-8 text-left outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <span className="flex items-center gap-1.5">
          <span
            className={`truncate text-[12.5px] leading-tight ${
              isActive ? "font-medium text-foreground" : "text-foreground/85"
            }`}
          >
            {c.title}
          </span>
          {c.pinned && !pinnedLook && (
            <Pin className="h-2.5 w-2.5 shrink-0 text-muted-foreground/60" />
          )}
        </span>
        {c.preview && (
          <span className="mt-1 block truncate text-[10.5px] leading-tight text-muted-foreground/90">
            {c.preview}
          </span>
        )}
        <span className="mt-1.5 flex items-center gap-1.5 text-[9.5px] text-muted-foreground/70 font-mono">
          {projectLabel && (
            <>
              <span className="truncate max-w-[110px] text-primary/70">{projectLabel}</span>
              <span className="opacity-40">·</span>
            </>
          )}
          <span className="tabular-nums whitespace-nowrap">
            {formatConversationTime(c.updatedAt)}
          </span>
        </span>
      </button>
      <div className="absolute right-1 top-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <ConversationRowMenu conversation={c} actions={actions} />
      </div>
    </div>
  );
}
