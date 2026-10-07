import { timeAgo } from "../utils/format";
import type { MemorySummary } from "../types/memory.types";

function OverviewStat({ value, label, onClick, active }: {
  value: number;
  label: string;
  onClick?: () => void;
  active?: boolean;
}) {
  const inner = (
    <>
      <p className={`text-sm font-semibold tabular-nums leading-none transition-colors duration-150 ${active ? "text-primary" : "text-foreground"}`}>{value}</p>
      <p className="mt-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
    </>
  );
  if (!onClick) {
    return <div className="px-4 first:pl-0">{inner}</div>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`group/stat rounded px-4 py-1 text-left transition-colors duration-150 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 first:pl-0 ${active ? "bg-accent/50" : ""}`}
    >
      {inner}
    </button>
  );
}

/**
 * Memory Overview — a hairline band of live counts, not stat cards. Each
 * figure filters the library below; nothing here is decorative.
 */
export function MemoryOverview({ summary, lastRememberedAt, importantActive, decisionsActive, reviewActive, onShowImportant, onShowDecisions, onShowReview }: {
  summary: MemorySummary;
  lastRememberedAt: string | null;
  importantActive: boolean;
  decisionsActive: boolean;
  reviewActive: boolean;
  onShowImportant: () => void;
  onShowDecisions: () => void;
  onShowReview: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-y-3 border-y border-border/60 py-3">
      <div className="flex items-center divide-x divide-border/60">
        <OverviewStat value={summary.total} label="Memories" />
        <OverviewStat value={summary.important} label="Important" onClick={onShowImportant} active={importantActive} />
        <OverviewStat value={summary.decisions} label="Decisions" onClick={onShowDecisions} active={decisionsActive} />
        <OverviewStat value={summary.needsReview} label="Need review" onClick={onShowReview} active={reviewActive} />
        {summary.archived > 0 && <OverviewStat value={summary.archived} label="Archived" />}
      </div>
      {lastRememberedAt && (
        <p className="ml-auto hidden text-[11px] tabular-nums text-muted-foreground sm:block">
          Last remembered {timeAgo(lastRememberedAt)}
        </p>
      )}
    </div>
  );
}
