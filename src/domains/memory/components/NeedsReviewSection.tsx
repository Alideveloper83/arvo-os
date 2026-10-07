import { daysSince, timeAgo, typeMeta } from "../utils/format";
import type { MemoryItem } from "../types/memory.types";

/**
 * Needs Attention — the one place the page raises its voice, and only
 * slightly: a muted amber rail, no badges, no red. Review opens the drawer
 * where Confirm / Edit / Archive live.
 */
export function NeedsReviewSection({ items, onReview }: {
  items: MemoryItem[];
  onReview: (item: MemoryItem) => void;
}) {
  if (items.length === 0) return null;

  return (
    <section aria-label="Needs attention" className="rounded-md border border-warning/20 bg-warning/[0.04] px-4 py-3">
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-warning/80" aria-hidden="true" />
        <p className="text-[11px] font-semibold uppercase tracking-wider text-warning/90">Needs attention</p>
        <p className="ml-auto text-[11px] tabular-nums text-muted-foreground">
          {items.length} {items.length === 1 ? "memory may" : "memories may"} need confirmation
        </p>
      </div>
      <ul className="mt-2 divide-y divide-warning/10">
        {items.map((item) => {
          const { label, accent } = typeMeta[item.type];
          const days = daysSince(item.lastConfirmedAt ?? item.updatedAt);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onReview(item)}
                aria-label={`Review memory: ${item.title}`}
                className="flex w-full min-w-0 items-center gap-3 rounded py-2 pl-1 pr-1 text-left transition-colors duration-200 hover:bg-warning/[0.06] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
              >
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 block text-[13px] font-medium">{item.title}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-[10.5px] text-muted-foreground">
                    <span className={`font-semibold uppercase tracking-wider ${accent}`}>{label}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Last confirmed {days >= 2 ? `${days} days ago` : timeAgo(item.lastConfirmedAt ?? item.updatedAt)}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 rounded-md border border-border/70 px-2 py-1 text-[11px] font-medium text-foreground/90 transition-colors duration-150 hover:bg-accent/60">
                  Review
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
