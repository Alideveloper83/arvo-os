import { Search } from "lucide-react";
import type { PaletteItem } from "./types";
import { PaletteResultRow } from "./PaletteResultRow";

function EmptyState({ q }: { q: string }) {
  return (
    <div className="px-6 py-12 text-center">
      <div className="mx-auto h-12 w-12 grid place-items-center rounded-full bg-muted mb-3">
        <Search className="h-5 w-5 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium">No results for "{q}"</p>
      <p className="mt-1 text-[11px] text-muted-foreground">Try a project name, a page, or a command like "New chat"</p>
    </div>
  );
}

export function PaletteResultList({
  listRef, grouped, flat, highlight, q, setHighlight, run,
}: {
  listRef: React.RefObject<HTMLDivElement | null>;
  grouped: { section: string; items: PaletteItem[] }[];
  flat: PaletteItem[];
  highlight: number;
  q: string;
  setHighlight: (n: number) => void;
  run: (i: PaletteItem) => void;
}) {
  return (
    <div ref={listRef} className="min-h-[300px] overflow-y-auto py-1.5">
      {flat.length === 0 ? (
        <EmptyState q={q} />
      ) : (
        grouped.map((g) => {
          let cursor = flat.indexOf(g.items[0]);
          return (
            <div key={g.section} className="py-1">
              <div className="px-3 py-1 text-[10px] uppercase tracking-widest text-muted-foreground font-medium">
                {g.section}
              </div>
              <div className="px-1.5">
                {g.items.map((it) => {
                  const idx = cursor++;
                  return (
                    <PaletteResultRow
                      key={it.id}
                      item={it}
                      idx={idx}
                      active={idx === highlight}
                      onHover={() => setHighlight(idx)}
                      onRun={() => run(it)}
                    />
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
