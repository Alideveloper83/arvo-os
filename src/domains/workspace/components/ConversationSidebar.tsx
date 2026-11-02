import { useMemo, useState } from "react";
import { Plus, Search, Pin, Trash2, Edit3, PinOff, Play, Archive, ArchiveRestore, Link2, Files } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { ScrollArea } from "@/shared/ui/scroll-area";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger,
} from "@/shared/ui/context-menu";
import { useProjects } from "@/domains/projects";
import { ConversationRow } from "./ConversationRow";
import type { Conversation, ConvBucket } from "../types/workspace.types";

const bucketLabel: Record<ConvBucket, string> = {
  today: "Today", yesterday: "Yesterday", week: "Earlier", older: "Earlier",
};

type ConvActions = {
  onSelect: (id: string) => void;
  onContinue: (id: string) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onCopyLink: (id: string) => void;
};

function ConvSection({
  label, items, activeId, pinnedLook, projectNameOf, ...a
}: { label: string; items: Conversation[]; activeId: string; pinnedLook?: boolean; projectNameOf: (c: Conversation) => string | undefined } & ConvActions) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 px-2.5 py-1">
        {pinnedLook && <Pin className="h-2.5 w-2.5 text-primary/70" />}
        <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground/80 font-medium">{label}</span>
        <span className="ml-auto text-[10px] text-muted-foreground/50 font-mono tabular-nums">{items.length}</span>
      </div>
      <div className="space-y-px">
        {items.map((c) => (
          <ContextMenu key={c.id}>
            <ContextMenuTrigger asChild>
              <div>
                <ConversationRow conversation={c} isActive={c.id === activeId} pinnedLook={pinnedLook} projectLabel={projectNameOf(c)} onSelect={a.onSelect} />
              </div>
            </ContextMenuTrigger>
            <ContextMenuContent className="w-52">
              <ContextMenuItem onClick={() => a.onContinue(c.id)}><Play className="mr-2 h-3.5 w-3.5" /> Continue</ContextMenuItem>
              <ContextMenuItem onClick={() => a.onRename(c.id)}><Edit3 className="mr-2 h-3.5 w-3.5" /> Rename</ContextMenuItem>
              <ContextMenuItem onClick={() => a.onDuplicate(c.id)}><Files className="mr-2 h-3.5 w-3.5" /> Duplicate</ContextMenuItem>
              <ContextMenuItem onClick={() => a.onTogglePin(c.id)}>
                {c.pinned ? <><PinOff className="mr-2 h-3.5 w-3.5" /> Unpin</> : <><Pin className="mr-2 h-3.5 w-3.5" /> Pin</>}
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem onClick={() => a.onCopyLink(c.id)}><Link2 className="mr-2 h-3.5 w-3.5" /> Copy link</ContextMenuItem>
              {c.archived ? (
                <ContextMenuItem onClick={() => a.onArchive(c.id)}><ArchiveRestore className="mr-2 h-3.5 w-3.5" /> Unarchive</ContextMenuItem>
              ) : (
                <ContextMenuItem onClick={() => a.onArchive(c.id)}><Archive className="mr-2 h-3.5 w-3.5" /> Archive</ContextMenuItem>
              )}
              <ContextMenuSeparator />
              <ContextMenuItem onClick={() => a.onDelete(c.id)} className="text-destructive focus:text-destructive">
                <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ))}
      </div>
    </div>
  );
}

export function ConversationSidebar({
  conversations, archived = [], activeId, onNew, emptyHint, ...actions
}: {
  conversations: Conversation[]; archived?: Conversation[]; activeId: string; onNew: () => void; emptyHint?: string;
} & ConvActions) {
  const [q, setQ] = useState("");
  const projects = useProjects();
  const projectNameOf = useMemo(() => {
    const byId = new Map(projects.map((pr) => [pr.id, pr.name]));
    return (c: Conversation) => (c.projectId ? byId.get(c.projectId) ?? "Unassigned" : c.project);
  }, [projects]);
  const filtered = conversations.filter((c) => c.title.toLowerCase().includes(q.toLowerCase()));
  const pinned = filtered.filter((c) => c.pinned);
  const rest = filtered.filter((c) => !c.pinned);

  const groups = useMemo(() => {
    const g: { today: Conversation[]; yesterday: Conversation[]; earlier: Conversation[] } = { today: [], yesterday: [], earlier: [] };
    rest.forEach((c) => {
      const b = c.bucket ?? "today";
      if (b === "today") g.today.push(c);
      else if (b === "yesterday") g.yesterday.push(c);
      else g.earlier.push(c);
    });
    return g;
  }, [rest]);

  return (
    <div className="flex h-full w-full flex-col">
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">Conversations</p>
          <button
            onClick={onNew}
            className="grid h-6 w-6 place-items-center rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            title="New chat (Ctrl/⌘ N)"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations" className="h-8 pl-7 text-xs bg-background/60" />
        </div>
      </div>

      {/* Radix wraps viewport content in an inline `display: table` box. A table
          sizes its columns to max-content and lets them overflow the box, so a
          `truncate` row still reaches past the 300px mobile sheet. `w-full` +
          `table-fixed` pins the columns to the container width instead, which is
          what makes ellipsis actually clip. */}
      <ScrollArea className="flex-1 [&_[data-radix-scroll-area-viewport]>div]:w-full [&_[data-radix-scroll-area-viewport]>div]:table-fixed">
        <div className="px-2 pb-4 space-y-5">
          {pinned.length > 0 && (
            <ConvSection label="Pinned" pinnedLook items={pinned} activeId={activeId} projectNameOf={projectNameOf} {...actions} />
          )}
          {groups.today.length > 0    && <ConvSection label={bucketLabel.today}     items={groups.today}     activeId={activeId} projectNameOf={projectNameOf} {...actions} />}
          {groups.yesterday.length > 0 && <ConvSection label={bucketLabel.yesterday} items={groups.yesterday} activeId={activeId} projectNameOf={projectNameOf} {...actions} />}
          {groups.earlier.length > 0   && <ConvSection label="Earlier"                items={groups.earlier}   activeId={activeId} projectNameOf={projectNameOf} {...actions} />}
          {archived.length > 0 && (
            <ConvSection label={`Archived · ${archived.length}`} items={archived.filter((c) => c.title.toLowerCase().includes(q.toLowerCase()))} activeId={activeId} projectNameOf={projectNameOf} {...actions} />
          )}
          {filtered.length === 0 && archived.length === 0 && (
            <div className="px-2 py-10 text-center text-[11px] text-muted-foreground">
              {conversations.length === 0 ? (emptyHint ?? "No chats yet — start one") : "No matching chats"}
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="border-t border-border p-2 shrink-0">
        <Button size="sm" onClick={onNew} className="h-8 w-full gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" /> New chat
        </Button>
      </div>
    </div>
  );
}
