import { useEffect, useMemo, useRef, useState } from "react";
import { Pin, Plus, Search } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { useMemory, type MemoryBoard } from "../hooks/useMemory";
import {
  isActive,
  matchesQuery,
  memoryEvents,
  needsReview,
  relatedMemory,
} from "../state/memory-store";
import {
  MEMORY_IMPORTANCES,
  type MemoryDraft,
  type MemoryImportance,
  type MemoryItem,
  type MemoryStatus,
  type MemoryType,
} from "../types/memory.types";
import { importanceMeta, typeMeta } from "../utils/format";
import { HeroMemory } from "./HeroMemory";
import { MemoryCard } from "./MemoryCard";
import { MemoryDetailSheet } from "./MemoryDetailSheet";
import { MemoryDialog } from "./MemoryDialog";
import { MemoryOverview } from "./MemoryOverview";
import { MemoryTimeline } from "./MemoryTimeline";
import { NeedsReviewSection } from "./NeedsReviewSection";
import { SectionLabel } from "@/shared/components/section-label";

type TypeFilter = "ALL" | MemoryType;
type ImportanceFilter = "ALL" | MemoryImportance;
type StatusFilter = "ALL" | MemoryStatus;

const TYPE_FILTERS: TypeFilter[] = ["ALL", "FACT", "PREFERENCE", "DECISION", "CONTEXT", "LESSON"];
const SUPPORTING_LIMIT = 4;
const EVENT_LIMIT = 6;

/** One row of memory wired to the board's lifecycle operations. */
function MemoryRow({
  item,
  board,
  setDetailId,
  setEditingItem,
  removeItem,
}: {
  item: MemoryItem;
  board: MemoryBoard;
  setDetailId: (id: string | null) => void;
  setEditingItem: (item: MemoryItem) => void;
  removeItem: (id: string) => void;
}) {
  return (
    <MemoryCard
      item={item}
      onOpen={(i) => setDetailId(i.id)}
      onTogglePin={board.togglePin}
      onEdit={setEditingItem}
      onArchive={board.archive}
      onRestore={board.restore}
      onDelete={removeItem}
    />
  );
}

/**
 * The Memory Center: what ArVO remembers about this project, what matters
 * most, what changed recently, and what is waiting for confirmation.
 */
export function ProjectMemory({ projectId }: { projectId: string }) {
  const board = useMemory(projectId);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [importanceFilter, setImportanceFilter] = useState<ImportanceFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [editingItem, setEditingItem] = useState<MemoryItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [showAllImportant, setShowAllImportant] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const importantRef = useRef<HTMLDivElement>(null);
  const allRef = useRef<HTMLDivElement>(null);
  const dialogOpen = creating || editingItem !== null;
  const searching = query.trim() !== "";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) return;
      if (dialogOpen) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialogOpen]);

  const detail = detailId ? (board.items.find((i) => i.id === detailId) ?? null) : null;
  const related = useMemo(
    () => (detail ? relatedMemory(board.items.filter(isActive), detail) : []),
    [board.items, detail],
  );
  const events = useMemo(
    () => memoryEvents(board.items.filter(isActive), EVENT_LIMIT),
    [board.items],
  );
  const lastRememberedAt = useMemo(() => {
    let latest: string | null = null;
    for (const i of board.items) if (!latest || i.createdAt > latest) latest = i.createdAt;
    return latest;
  }, [board.items]);

  const filtered = useMemo(
    () =>
      board.items.filter((i) => {
        if (statusFilter === "ALL") {
          if (i.status === "ARCHIVED") return false;
          if (pinnedOnly && !i.pinned) return false;
        } else if (statusFilter === "NEEDS_REVIEW") {
          if (!needsReview(i)) return false;
        } else if (i.status !== statusFilter) {
          return false;
        }
        return (
          (typeFilter === "ALL" || i.type === typeFilter) &&
          (importanceFilter === "ALL" || i.importance === importanceFilter) &&
          matchesQuery(i, query)
        );
      }),
    [board.items, typeFilter, importanceFilter, statusFilter, pinnedOnly, query],
  );
  const filtersActive =
    searching ||
    typeFilter !== "ALL" ||
    importanceFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    pinnedOnly;

  const closeDialog = () => {
    setEditingItem(null);
    setCreating(false);
  };

  const handleSubmit = async (draft: MemoryDraft) => {
    const saved = editingItem
      ? await board.update(editingItem.id, draft)
      : await board.create(draft);
    if (saved) closeDialog();
  };

  const removeItem = async (id: string) => {
    if ((await board.remove(id)) && detailId === id) setDetailId(null);
  };

  const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) =>
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const clearAll = () => {
    setQuery("");
    setTypeFilter("ALL");
    setImportanceFilter("ALL");
    setStatusFilter("ALL");
    setPinnedOnly(false);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-6">
      {/* Header — the page's thesis line, then the tools. */}
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-lg font-semibold tracking-tight">Project Memory</h1>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
            The decisions, preferences, context and lessons ArVO keeps as persistent project
            context.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-0.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search memories..."
              aria-label="Search memories"
              className="h-8 w-36 pl-8 text-sm md:w-52"
            />
          </div>
          <Button size="sm" className="h-8 gap-1.5" onClick={() => setCreating(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Memory
          </Button>
        </div>
      </div>

      {board.items.length === 0 ? (
        <div className="flex min-h-52 flex-col items-start justify-center border-y border-border/50 py-8 pl-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Project memory
          </p>
          <p className="mt-2 text-sm font-medium">Nothing remembered yet.</p>
          <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
            Once important decisions, preferences, context and lessons are added, they'll live here
            as persistent project context for ArVO.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-4 h-8 gap-1.5"
            onClick={() => setCreating(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Add first memory
          </Button>
        </div>
      ) : searching ? (
        <section aria-label="Search results" className="animate-fade-up">
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Search results
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {filtered.length} {filtered.length === 1 ? "memory" : "memories"} matching &ldquo;
              {query.trim()}&rdquo;
            </p>
            <button
              type="button"
              className="ml-auto text-xs font-medium text-primary underline-offset-2 hover:underline"
              onClick={() => setQuery("")}
            >
              Clear search
            </button>
          </div>
          {filtered.length === 0 ? (
            <div className="flex min-h-32 flex-col items-center justify-center gap-1 text-center">
              <p className="text-sm font-medium">No memories match &ldquo;{query.trim()}&rdquo;.</p>
              <p className="max-w-xs text-xs text-muted-foreground">
                Try another word, or remember it as a new memory.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/50">
              {filtered.map((item) => (
                <MemoryRow
                  key={item.id}
                  item={item}
                  board={board}
                  setDetailId={setDetailId}
                  setEditingItem={setEditingItem}
                  removeItem={removeItem}
                />
              ))}
            </ul>
          )}
        </section>
      ) : (
        <>
          <MemoryOverview
            summary={board.summary}
            lastRememberedAt={lastRememberedAt}
            importantActive={false}
            decisionsActive={typeFilter === "DECISION"}
            reviewActive={statusFilter === "NEEDS_REVIEW"}
            onShowImportant={() => scrollTo(importantRef)}
            onShowDecisions={() => {
              setTypeFilter(typeFilter === "DECISION" ? "ALL" : "DECISION");
              scrollTo(allRef);
            }}
            onShowReview={() => {
              setStatusFilter(statusFilter === "NEEDS_REVIEW" ? "ALL" : "NEEDS_REVIEW");
              scrollTo(allRef);
            }}
          />

          {/* Primary composition: the memory to read first, and the trace of activity beside it. */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_264px] lg:gap-8">
            <div ref={importantRef} className="min-w-0">
              <SectionLabel className="mb-2">Important</SectionLabel>
              {board.important.length === 0 ? (
                <p className="pl-1 text-xs leading-relaxed text-muted-foreground">
                  Nothing pinned or high-importance yet. Pin a memory to keep it here.
                </p>
              ) : (
                <>
                  <HeroMemory
                    item={board.important[0]}
                    onOpen={(i) => setDetailId(i.id)}
                    onTogglePin={board.togglePin}
                  />
                  {board.important.length > 1 && (
                    <ul className="mt-2 divide-y divide-border/50">
                      {(showAllImportant
                        ? board.important.slice(1)
                        : board.important.slice(1, 1 + SUPPORTING_LIMIT)
                      ).map((item) => (
                        <MemoryRow
                          key={item.id}
                          item={item}
                          board={board}
                          setDetailId={setDetailId}
                          setEditingItem={setEditingItem}
                          removeItem={removeItem}
                        />
                      ))}
                    </ul>
                  )}
                  {board.important.length > 1 + SUPPORTING_LIMIT && (
                    <button
                      type="button"
                      className="mt-1.5 pl-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
                      onClick={() => setShowAllImportant((v) => !v)}
                    >
                      {showAllImportant ? "Show less" : `View all (${board.important.length})`}
                    </button>
                  )}
                </>
              )}
            </div>

            <aside className="min-w-0" aria-label="Memory activity">
              <SectionLabel className="mb-2">Memory activity</SectionLabel>
              <MemoryTimeline events={events} onOpen={(item) => setDetailId(item.id)} />
            </aside>
          </div>

          <NeedsReviewSection items={board.reviewDue} onReview={(item) => setDetailId(item.id)} />

          {/* The library: everything, filterable. */}
          <section ref={allRef}>
            <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    All memory
                  </p>
                  <div className="hidden h-px flex-1 bg-border/60 sm:block" aria-hidden="true" />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Everything ArVO remembers about this project.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <div
                  className="flex flex-wrap gap-1"
                  role="group"
                  aria-label="Filter by memory type"
                >
                  {TYPE_FILTERS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTypeFilter(f)}
                      className={`h-7 rounded-md px-2.5 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 ${
                        typeFilter === f
                          ? "bg-accent text-foreground"
                          : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                      }`}
                    >
                      {f === "ALL" ? "All" : typeMeta[f].plural}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-pressed={pinnedOnly}
                  onClick={() => setPinnedOnly((v) => !v)}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 ${
                    pinnedOnly
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  }`}
                >
                  <Pin className="h-3 w-3" aria-hidden="true" /> Pinned
                </button>
                <Select
                  value={importanceFilter}
                  onValueChange={(v) => setImportanceFilter(v as ImportanceFilter)}
                >
                  <SelectTrigger
                    className="h-7 w-[118px] px-2 text-xs text-muted-foreground"
                    aria-label="Filter by importance"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Any importance</SelectItem>
                    {MEMORY_IMPORTANCES.map((level) => (
                      <SelectItem key={level} value={level}>
                        {importanceMeta[level].label} importance
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={statusFilter}
                  onValueChange={(v) => setStatusFilter(v as StatusFilter)}
                >
                  <SelectTrigger
                    className="h-7 w-[118px] px-2 text-xs text-muted-foreground"
                    aria-label="Filter by lifecycle status"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Active + review</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="NEEDS_REVIEW">Needs review</SelectItem>
                    <SelectItem value="ARCHIVED">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="flex min-h-40 flex-col items-center justify-center gap-1 text-center">
                <p className="text-sm font-medium">
                  {statusFilter === "ARCHIVED"
                    ? "Nothing archived yet."
                    : "No memories match these filters."}
                </p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  {statusFilter === "ARCHIVED"
                    ? "Archived memories stay here for history — archive one from its row or drawer."
                    : "Try another filter, or clear them to see everything again."}
                </p>
                {filtersActive && (
                  <button
                    type="button"
                    className="mt-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
                    onClick={clearAll}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-border/50">
                {filtered.map((item) => (
                  <MemoryRow
                    key={item.id}
                    item={item}
                    board={board}
                    setDetailId={setDetailId}
                    setEditingItem={setEditingItem}
                    removeItem={removeItem}
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <MemoryDialog
        open={dialogOpen}
        item={editingItem}
        projectId={projectId}
        onSubmit={handleSubmit}
        onDelete={removeItem}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      />
      <MemoryDetailSheet
        item={detail}
        related={related}
        onOpenRelated={(item) => setDetailId(item.id)}
        onClose={() => setDetailId(null)}
        onEdit={() => {
          if (detail) {
            setEditingItem(detail);
            setDetailId(null);
          }
        }}
        onTogglePin={() => {
          if (detail) board.togglePin(detail.id);
        }}
        onConfirm={() => {
          if (detail) board.confirm(detail.id);
        }}
        onArchive={() => {
          if (detail) board.archive(detail.id);
          setDetailId(null);
        }}
        onRestore={() => {
          if (detail) board.restore(detail.id);
        }}
        onDelete={() => removeItem(detail?.id ?? "")}
      />
    </div>
  );
}
