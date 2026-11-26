import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { findProject } from "@/app/read-models";
import { useKnowledge } from "../hooks/useKnowledge";
import { matchesQuery, relatedKnowledge } from "../state/knowledge-store";
import type { GraphNode } from "../state/knowledge-graph";
import {
  type KnowledgeDraft,
  type KnowledgeItem,
  type KnowledgeType,
} from "../types/knowledge.types";
import { timeAgo, typeMeta } from "../utils/format";
import { KnowledgeCard } from "./KnowledgeCard";
import { KnowledgeCore } from "./KnowledgeCore";
import { KnowledgeDetailSheet } from "./KnowledgeDetailSheet";
import { KnowledgeDialog } from "./KnowledgeDialog";
import { SectionLabel } from "@/shared/components/section-label";

type TypeFilter = "ALL" | KnowledgeType;

/** §14 reading order for the Knowledge Base controls. */
const FILTERS: TypeFilter[] = ["ALL", "DOCUMENT", "RESEARCH", "DECISION", "NOTE", "LINK"];

/** Compact editorial row for the Pinned / Recently updated columns. */
function KnowledgeRow({
  item,
  onOpen,
}: {
  item: KnowledgeItem;
  onOpen: (item: KnowledgeItem) => void;
}) {
  const { label, accent, dot } = typeMeta[item.type];
  const sub = item.description || item.content;
  return (
    <li className="group relative">
      <span
        className={`absolute -left-0.5 top-2.5 h-[calc(100%-1.25rem)] w-px ${dot}`}
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-label={`${label}: ${item.title}`}
        className="flex w-full min-w-0 flex-col rounded-md px-2.5 py-2 text-left transition-all duration-200 hover:bg-accent/40 hover:translate-x-px motion-reduce:transition-none motion-reduce:hover:translate-x-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <span className={`text-[9.5px] font-semibold uppercase tracking-[0.14em] ${accent}`}>
            {label}
          </span>
          {item.pinned && (
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" aria-label="Pinned" />
          )}
          <span className="ml-auto shrink-0 text-[10px] tabular-nums text-muted-foreground">
            {timeAgo(item.updatedAt)}
          </span>
        </span>
        <span className="mt-0.5 line-clamp-1 text-[13px] font-medium leading-snug">
          {item.title}
        </span>
        {sub && (
          <span className="mt-0.5 line-clamp-1 break-words text-[11.5px] leading-relaxed text-muted-foreground">
            {sub}
          </span>
        )}
      </button>
    </li>
  );
}

export function ProjectKnowledge({ projectId }: { projectId: string }) {
  const board = useKnowledge(projectId);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [showAllPinned, setShowAllPinned] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const sourcesRef = useRef<HTMLElement>(null);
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
    () => (detail ? relatedKnowledge(board.items, detail) : []),
    [board.items, detail],
  );
  const filtered = useMemo(
    () =>
      board.items.filter(
        (i) => (typeFilter === "ALL" || i.type === typeFilter) && matchesQuery(i, query),
      ),
    [board.items, typeFilter, query],
  );
  const pinnedItems = useMemo(() => board.items.filter((i) => i.pinned), [board.items]);
  const recent = board.items.slice(0, 5);
  const filtersActive = searching || typeFilter !== "ALL";

  const closeDialog = () => {
    setEditingItem(null);
    setCreating(false);
  };

  const handleSubmit = async (draft: KnowledgeDraft) => {
    const saved = editingItem
      ? await board.update(editingItem.id, draft)
      : await board.create(draft);
    if (saved) closeDialog();
  };

  const removeItem = async (id: string) => {
    if ((await board.remove(id)) && detailId === id) setDetailId(null);
  };

  const exploreConcept = (node: GraphNode) => {
    if (node.kind === "type" && node.type) {
      setTypeFilter(node.type);
      setQuery("");
    } else {
      setTypeFilter("ALL");
      setQuery(node.label);
    }
    sourcesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openItem = (item: KnowledgeItem) => setDetailId(item.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-6">
      {/* Header — the page's thesis line, then the tools. */}
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-lg font-semibold tracking-tight">Project Knowledge</h1>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
            The documents, research, decisions and references this project was built on.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-0.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search knowledge..."
              aria-label="Search knowledge"
              className="h-8 w-36 pl-8 text-sm md:w-52"
            />
          </div>
          <Button size="sm" className="h-8 gap-1.5" onClick={() => setCreating(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Knowledge
          </Button>
        </div>
      </div>

      {board.items.length === 0 ? (
        <div className="flex min-h-52 flex-col items-start justify-center border-y border-border/50 py-8 pl-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Project knowledge
          </p>
          <p className="mt-2 text-sm font-medium">Nothing captured yet.</p>
          <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
            Store documentation, research findings, decisions and references here, and the knowledge
            network will map how they connect.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-4 h-8 gap-1.5"
            onClick={() => setCreating(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Add first knowledge
          </Button>
        </div>
      ) : (
        <>
          {/* Signature: the concept network is the page's opening statement. */}
          <KnowledgeCore
            projectName={findProject(projectId)?.name ?? "ArVO"}
            items={board.items}
            query={query}
            onOpenItem={openItem}
            onExplore={exploreConcept}
            onAdd={() => setCreating(true)}
          />

          <div className="grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-2">
            <section aria-label="Pinned knowledge">
              <SectionLabel className="mb-2">Pinned</SectionLabel>
              {pinnedItems.length === 0 ? (
                <p className="pl-2 text-xs leading-relaxed text-muted-foreground">
                  Nothing pinned yet. Pin knowledge to keep it here.
                </p>
              ) : (
                <>
                  <ul className="space-y-px">
                    {(showAllPinned ? pinnedItems : pinnedItems.slice(0, 5)).map((item) => (
                      <KnowledgeRow key={item.id} item={item} onOpen={openItem} />
                    ))}
                  </ul>
                  {pinnedItems.length > 5 && (
                    <button
                      type="button"
                      className="mt-1.5 pl-2 text-xs font-medium text-primary underline-offset-2 transition-colors duration-150 hover:text-foreground hover:underline"
                      onClick={() => setShowAllPinned((v) => !v)}
                    >
                      {showAllPinned ? "Show less" : `View all (${pinnedItems.length})`}
                    </button>
                  )}
                </>
              )}
            </section>

            <section aria-label="Recently updated knowledge">
              <SectionLabel className="mb-2">Recently updated</SectionLabel>
              <ul className="space-y-px">
                {recent.map((item) => (
                  <KnowledgeRow key={item.id} item={item} onOpen={openItem} />
                ))}
              </ul>
            </section>
          </div>

          {/* The library: everything, filterable. */}
          <section ref={sourcesRef} className="scroll-mt-4">
            <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Knowledge base
                  </p>
                  <div className="hidden h-px flex-1 bg-border/60 sm:block" aria-hidden="true" />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Everything stored in this project.
                </p>
              </div>
              <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by type">
                {FILTERS.map((f) => (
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
            </div>

            {searching && (
              <div className="mb-2 flex flex-wrap items-baseline gap-3 animate-fade-up">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Search results
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {filtered.length} {filtered.length === 1 ? "knowledge item" : "knowledge items"}{" "}
                  matching &ldquo;{query.trim()}&rdquo;
                </p>
                <button
                  type="button"
                  className="ml-auto text-xs font-medium text-primary underline-offset-2 hover:underline"
                  onClick={() => setQuery("")}
                >
                  Clear search
                </button>
              </div>
            )}

            {filtered.length === 0 ? (
              <div className="flex min-h-40 flex-col items-center justify-center gap-1 text-center">
                <p className="text-sm font-medium">
                  {searching ? (
                    <>No knowledge matches &ldquo;{query.trim()}&rdquo;.</>
                  ) : typeFilter !== "ALL" ? (
                    `No ${typeMeta[typeFilter].plural.toLowerCase()} yet.`
                  ) : (
                    "No knowledge matches these filters."
                  )}
                </p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  {searching
                    ? "Try another word, or capture it as new knowledge."
                    : "Try another filter, or capture something new."}
                </p>
                {filtersActive && (
                  <button
                    type="button"
                    className="mt-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
                    onClick={() => {
                      setQuery("");
                      setTypeFilter("ALL");
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-border/50">
                {filtered.map((item) => (
                  <KnowledgeCard
                    key={item.id}
                    item={item}
                    onOpen={openItem}
                    onTogglePin={board.togglePin}
                    onEdit={setEditingItem}
                    onDelete={removeItem}
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <KnowledgeDialog
        open={dialogOpen}
        item={editingItem}
        projectId={projectId}
        onSubmit={handleSubmit}
        onDelete={(id) => {
          removeItem(id);
          closeDialog();
        }}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      />
      <KnowledgeDetailSheet
        item={detail}
        related={related}
        onOpenRelated={openItem}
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
        onDelete={() => {
          if (detail) removeItem(detail.id);
        }}
      />
    </div>
  );
}
