import { Fragment, useMemo, useState } from "react";
import { Folder, Pin, Plus, Search } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { ScrollArea } from "@/shared/ui/scroll-area";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/shared/ui/context-menu";
import { useProjectDirectory } from "@/app/read-models";
import { ConversationRow } from "./ConversationRow";
import { rowActions, type RowActionHandlers } from "./ConversationRowActions";
import {
  BUCKET_LABEL,
  ownershipGroups,
  railSections,
  searchConversations,
} from "../utils/conversation-query";
import type { Conversation } from "../types/workspace.types";

type RowPass = {
  items: Conversation[];
  activeId: string;
  pinnedLook?: boolean;
  projectNameOf: (c: Conversation) => string | undefined;
  onSelect: (id: string) => void;
} & RowActionHandlers;

function SectionHeader({
  label,
  count,
  pinnedLook,
  category,
}: {
  label: string;
  count: number;
  pinnedLook?: boolean;
  /** A category heading owns the sections under it, so it reads heavier than one. */
  category?: boolean;
}) {
  return (
    <div
      className="flex items-center gap-1.5 px-2.5 py-1"
      data-slot={category ? "rail-category" : undefined}
      data-category={category ? label : undefined}
    >
      {category ? (
        <Folder className="h-2.5 w-2.5 shrink-0 text-primary/60" />
      ) : (
        pinnedLook && <Pin className="h-2.5 w-2.5 text-primary/70" />
      )}
      <span
        className={`truncate text-[10px] uppercase tracking-[0.15em] ${
          category ? "font-semibold text-muted-foreground" : "font-medium text-muted-foreground/80"
        }`}
      >
        {label}
      </span>
      <span className="ml-auto shrink-0 text-[10px] font-mono tabular-nums text-muted-foreground/50">
        {count}
      </span>
    </div>
  );
}

/**
 * Rows plus their right-click menu. The kebab inside each row and this menu both come
 * from `rowActions`, so the two affordances offer exactly the same six things.
 */
function ConvList({ items, activeId, pinnedLook, projectNameOf, ...actions }: RowPass) {
  return (
    <div className="space-y-px">
      {items.map((c) => (
        <ContextMenu key={c.id}>
          <ContextMenuTrigger asChild>
            <ConversationRow
              conversation={c}
              isActive={c.id === activeId}
              pinnedLook={pinnedLook}
              projectLabel={projectNameOf(c)}
              {...actions}
            />
          </ContextMenuTrigger>
          <ContextMenuContent className="w-52">
            {rowActions(c, actions).map((item) => (
              <Fragment key={item.key}>
                {item.separatorBefore && <ContextMenuSeparator />}
                <ContextMenuItem
                  onSelect={item.run}
                  className={item.danger ? "text-destructive focus:text-destructive" : undefined}
                >
                  <item.icon className="mr-2 h-3.5 w-3.5" />
                  {item.label}
                </ContextMenuItem>
              </Fragment>
            ))}
          </ContextMenuContent>
        </ContextMenu>
      ))}
    </div>
  );
}

/** An empty state names the action that resolves it, in the rail's own words. */
function RailNotice({
  title,
  detail,
  action,
  onAction,
}: {
  title: string;
  detail: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="px-2 py-6 text-center">
      <p className="text-[11.5px] font-medium text-foreground/80">{title}</p>
      <p className="mx-auto mt-1 max-w-[230px] text-[10.5px] leading-relaxed text-muted-foreground">
        {detail}
      </p>
      <Button size="sm" variant="outline" onClick={onAction} className="mt-3 h-7 text-xs">
        {action}
      </Button>
    </div>
  );
}

function ConvSection({
  label,
  pinnedLook,
  items,
  ...rest
}: Omit<RowPass, "items"> & { label: string; items: Conversation[]; pinnedLook?: boolean }) {
  return (
    <div className="space-y-1.5">
      <SectionHeader label={label} count={items.length} pinnedLook={pinnedLook} />
      <ConvList items={items} {...rest} />
    </div>
  );
}

/**
 * The pinned run and the recency buckets under it — the same sectioning for a
 * category of the global library and for a project Workspace's own flat list, so
 * the two surfaces cannot show the same history in two different shapes.
 */
function CategorySections(props: RowPass) {
  const { items, ...rest } = props;
  const { pinned, buckets } = railSections(items);
  return (
    <div className="space-y-3">
      {pinned.length > 0 && <ConvSection label="Pinned" pinnedLook items={pinned} {...rest} />}
      {buckets.map((section) => (
        <ConvSection
          key={section.bucket}
          label={BUCKET_LABEL[section.bucket]}
          items={section.conversations}
          {...rest}
        />
      ))}
    </div>
  );
}

export function ConversationSidebar({
  conversations,
  archived = [],
  activeId,
  onNew,
  emptyHint,
  groupedByProject = false,
  ...actions
}: {
  conversations: Conversation[];
  archived?: Conversation[];
  activeId: string;
  onNew: () => void;
  emptyHint?: string;
  /**
   * The global Workspace is the whole library, so it announces which category each
   * chat belongs to. A project Workspace lists only that project's chats, so it
   * keeps the plain sections and adds no headings that would repeat the scope.
   */
  groupedByProject?: boolean;
} & Omit<RowPass, "items" | "activeId" | "pinnedLook" | "projectNameOf">) {
  const [q, setQ] = useState("");
  const projects = useProjectDirectory();
  const nameById = useMemo(() => new Map(projects.map((pr) => [pr.id, pr.name])), [projects]);
  const projectNameOf = useMemo(
    () => (c: Conversation) =>
      c.projectId ? (nameById.get(c.projectId) ?? "Unassigned") : c.project,
    [nameById],
  );
  // Titles *and* message bodies, through the matcher every other search surface
  // uses. `searchConversations` already returns them in rail order, so a filter
  // narrows the library without re-sorting it or searching one category at a time.
  const hits = useMemo(() => searchConversations(conversations, q), [conversations, q]);
  const matched = useMemo(() => hits.map((h) => h.conversation), [hits]);
  const groups = useMemo(
    () => (groupedByProject ? ownershipGroups(matched, (id) => nameById.get(id)) : []),
    [groupedByProject, matched, nameById],
  );
  const archivedHits = useMemo(
    () => searchConversations(archived, q).map((h) => h.conversation),
    [archived, q],
  );

  const listPass = { activeId, projectNameOf, ...actions };

  return (
    <div className="flex h-full w-full flex-col">
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">
            Conversations
          </p>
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
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search conversations"
            className="h-8 pl-7 text-xs bg-background/60"
          />
        </div>
      </div>

      {/* Radix wraps viewport content in an inline `display: table` box. A table
          sizes its columns to max-content and lets them overflow the box, so a
          `truncate` row still reaches past the 300px mobile sheet. `w-full` +
          `table-fixed` pins the columns to the container width instead, which is
          what makes ellipsis actually clip. */}
      <ScrollArea className="flex-1 [&_[data-radix-scroll-area-viewport]>div]:w-full [&_[data-radix-scroll-area-viewport]>div]:table-fixed">
        <div className="px-2 pb-4 space-y-5">
          {groupedByProject
            ? groups.map((group) => (
                <div key={group.key} data-ownership={group.kind} className="space-y-2.5">
                  <SectionHeader category label={group.label} count={group.conversations.length} />
                  <CategorySections items={group.conversations} {...listPass} />
                </div>
              ))
            : matched.length > 0 && <CategorySections items={matched} {...listPass} />}
          {hits.length === 0 &&
            (conversations.length === 0 ? (
              <RailNotice
                title={emptyHint ?? "No conversations yet"}
                detail="Your first message creates the chat and saves it — nothing is stored before that."
                action="New chat"
                onAction={onNew}
              />
            ) : (
              <RailNotice
                title={`No chats match “${q.trim()}”`}
                detail="Search covers chat titles and message text."
                action="Clear search"
                onAction={() => setQ("")}
              />
            ))}
          {/* The archive stays a destination rather than a dead end: its header counts
              the rows the filter left, and its own empty state says how to fill it.
              Marked so the active list and the archived list are two readable regions
              of one rail rather than one undifferentiated column of rows. */}
          <div className="space-y-1.5" data-section="archived">
            <SectionHeader
              label={`Archived · ${archivedHits.length}`}
              count={archivedHits.length}
            />
            {archived.length === 0 ? (
              <p className="px-2.5 text-[10.5px] leading-relaxed text-muted-foreground">
                Nothing archived yet — archive a chat from its actions to keep it out of this list
                without deleting it.
              </p>
            ) : archivedHits.length === 0 ? (
              <div className="px-2.5">
                <p className="text-[10.5px] text-muted-foreground">
                  No archived chats match this search.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setQ("")}
                  className="mt-2 h-6 text-[10px]"
                >
                  Clear search
                </Button>
              </div>
            ) : (
              <ConvList items={archivedHits} {...listPass} />
            )}
          </div>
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
