import { Pin } from "lucide-react";
import { formatConversationTime } from "../utils/workspace.utils";
import type { Conversation } from "../types/workspace.types";

export function ConversationRow({ conversation, isActive, pinnedLook, projectLabel, onSelect }: {
  conversation: Conversation; isActive: boolean; pinnedLook?: boolean; projectLabel?: string; onSelect: (id: string) => void;
}) {
  const c = conversation;
  return (
    <div
      onClick={() => onSelect(c.id)}
      className={`group relative rounded-lg cursor-pointer transition-all duration-150 ${
        isActive ? "bg-primary/10 shadow-sm" : "hover:bg-accent/60"
      }`}
    >
      {isActive && <span className="absolute left-0 top-2.5 bottom-2.5 w-0.5 rounded-r bg-primary" aria-hidden />}
      <div className="flex items-start gap-2 px-2.5 py-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className={`truncate text-[12.5px] leading-tight ${isActive ? "font-medium text-foreground" : "text-foreground/85"}`}>
              {c.title}
            </p>
            {c.pinned && !pinnedLook && <Pin className="h-2.5 w-2.5 shrink-0 text-muted-foreground/60" />}
          </div>
          {c.preview && (
            <p className="mt-1 truncate text-[10.5px] text-muted-foreground/90 leading-tight">{c.preview}</p>
          )}
          <div className="mt-1.5 flex items-center gap-1.5 text-[9.5px] text-muted-foreground/70 font-mono">
            {projectLabel && (
              <>
                <span className="truncate max-w-[110px] text-primary/70">{projectLabel}</span>
                <span className="opacity-40">·</span>
              </>
            )}
            {c.model && (
              <>
                <span className="inline-flex items-center gap-1">
                  <span className="h-1 w-1 rounded-full bg-primary/60" />
                  <span className="truncate max-w-[110px]">{c.model}</span>
                </span>
                <span className="opacity-40">·</span>
              </>
            )}
            <span className="tabular-nums whitespace-nowrap">{formatConversationTime(c.updatedAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
