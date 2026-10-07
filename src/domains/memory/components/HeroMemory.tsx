import { Pin, PinOff } from "lucide-react";
import { Button } from "@/shared/ui/button";
import type { MemoryItem } from "../types/memory.types";
import { importanceMeta, statusMeta, timeAgo, typeMeta } from "../utils/format";

/**
 * The single memory that deserves to be read first: one elevated record with
 * real content, distinct from — but built from the same parts as — the
 * supporting rows beneath it.
 */
export function HeroMemory({ item, onOpen, onTogglePin }: {
  item: MemoryItem;
  onOpen: (item: MemoryItem) => void;
  onTogglePin: (id: string) => void;
}) {
  const { label, accent, dot } = typeMeta[item.type];
  const tone = importanceMeta[item.importance];
  const status = statusMeta[item.status];

  return (
    <div className="group relative rounded-lg border border-border/60 bg-card/60 shadow-card transition-colors duration-200 hover:border-border">
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-label={`Open memory: ${item.title}`}
        className="w-full min-w-0 rounded-lg p-4 pr-10 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
      >
        <span className="flex items-center gap-2">
          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
          <span className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${accent}`}>{label}</span>
        </span>
        <p className="mt-2 text-[15px] font-semibold leading-snug break-words">{item.title}</p>
        <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed break-words text-muted-foreground">
          {item.content}
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] uppercase tracking-wider text-muted-foreground">
          <span>{tone.label}</span>
          <span aria-hidden="true">·</span>
          <span className={status.className}>{status.label}</span>
          {item.lastConfirmedAt && (
            <span className="normal-case tracking-normal">· Confirmed {timeAgo(item.lastConfirmedAt)}</span>
          )}
          {item.tags.length > 0 && (
            <span className="ml-auto flex min-w-0 gap-1.5 normal-case tracking-normal font-mono text-[10px]">
              {item.tags.slice(0, 3).map((t) => (
                <span key={t} className="rounded bg-accent/50 px-1.5 py-0.5 text-muted-foreground">{t}</span>
              ))}
            </span>
          )}
        </p>
      </button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={item.pinned ? "Unpin memory" : "Pin memory"}
        onClick={() => onTogglePin(item.id)}
        className={`absolute right-2 top-2.5 h-7 w-7 transition-all duration-200 motion-reduce:transition-none active:scale-90 motion-reduce:active:scale-100 ${
          item.pinned ? "text-primary/80" : "text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        }`}
      >
        {item.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
      </Button>
    </div>
  );
}
