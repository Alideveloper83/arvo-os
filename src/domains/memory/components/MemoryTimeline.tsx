import { useMemo } from "react";
import type { MemoryEvent, MemoryItem } from "../types/memory.types";
import { dayLabel, importanceMeta, timeOfDay, typeMeta } from "../utils/format";

/**
 * Memory Activity — a quiet vertical trace of what ArVO retained and when.
 * Reads as history, not notifications: mono timestamps, accent type labels,
 * one hairline rail.
 */
export function MemoryTimeline({ events, onOpen }: { events: MemoryEvent[]; onOpen: (item: MemoryItem) => void }) {
  const groups = useMemo(() => {
    const out: { day: string; events: MemoryEvent[] }[] = [];
    for (const event of events) {
      const day = dayLabel(event.at);
      const last = out[out.length - 1];
      if (last && last.day === day) last.events.push(event);
      else out.push({ day, events: [event] });
    }
    return out;
  }, [events]);

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <div key={group.day}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{group.day}</p>
          <ol className="mt-1.5 border-l border-border/70">
            {group.events.map((event) => {
              const { label, accent, dot } = typeMeta[event.item.type];
              const tone = importanceMeta[event.item.importance];
              return (
                <li key={event.id} className="relative pl-3.5">
                  <span
                    className={`absolute -left-[3.5px] top-3 h-1.5 w-1.5 rounded-full ${dot}`}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    onClick={() => onOpen(event.item)}
                    aria-label={`Open memory: ${event.item.title}`}
                    className="block w-full min-w-0 rounded-md py-1.5 pr-1 text-left transition-all duration-200 hover:bg-accent/40 hover:translate-x-px motion-reduce:transition-none motion-reduce:hover:translate-x-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
                  >
                    <span className="flex items-baseline gap-2">
                      <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{timeOfDay(event.at)}</span>
                      <span className={`text-[10px] font-semibold uppercase tracking-[0.12em] ${accent}`}>{label}</span>
                      <span className="ml-auto text-[9px] uppercase tracking-wider text-muted-foreground/70">{tone.label}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-1 block break-words text-[12.5px] leading-snug">
                      {event.item.title}
                    </span>
                    <span className="mt-0.5 line-clamp-1 block break-words text-[11px] leading-relaxed text-muted-foreground/80">
                      {event.kind === "updated" ? "Revised what ArVO holds here" : "Newly retained project context"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}
