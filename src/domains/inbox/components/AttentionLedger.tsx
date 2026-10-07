import { ArrowUpRight, CircleCheck } from "lucide-react";
import type { AttentionItem } from "@/app/read-models";

const TONE_DOT: Record<AttentionItem["tone"], string> = {
  destructive: "bg-destructive",
  warning: "bg-warning",
  muted: "bg-muted-foreground/50",
};

export function AttentionLedger({
  items, onOpen, compactEmpty,
}: {
  items: AttentionItem[];
  onOpen: (item: AttentionItem) => void;
  /** When true, an empty ledger is still rendered (the "Needs attention" tab). */
  compactEmpty?: boolean;
}) {
  if (items.length === 0) {
    if (!compactEmpty) return null;
    return (
      <section className="rounded-xl border border-border bg-card px-5 py-8 text-center">
        <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-success/10">
          <CircleCheck className="h-4 w-4 text-success" />
        </div>
        <p className="text-[12.5px] font-medium">Nothing needs your attention right now.</p>
        <p className="mt-1 text-[11px] text-muted-foreground">Overdue work and pending reviews will surface here.</p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden />
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em]">Needs attention</h2>
        <span className="ml-auto font-mono text-[10px] tabular-nums text-muted-foreground">{items.length}</span>
      </div>
      <div className="divide-y divide-border/60">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onOpen(item)}
            className="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
          >
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${TONE_DOT[item.tone]}`} aria-hidden />
            <span className="min-w-0 flex-1 truncate text-[12.5px] leading-snug">{item.title}</span>
            <span className="hidden shrink-0 text-[10.5px] text-muted-foreground sm:block">{item.meta}</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/0 transition-colors group-hover:text-muted-foreground" />
          </button>
        ))}
      </div>
    </section>
  );
}
