import { cn } from "@/shared/utils/cn";
import type { PaletteItem } from "./types";

export function PaletteResultRow({
  item, idx, active, onHover, onRun,
}: { item: PaletteItem; idx: number; active: boolean; onHover: () => void; onRun: () => void }) {
  return (
    <button
      data-idx={idx}
      onMouseEnter={onHover}
      onClick={onRun}
      className={cn(
        "group w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors",
        active ? "bg-accent text-foreground" : "text-foreground/85 hover:bg-accent/60",
      )}
    >
      <item.icon className={cn("h-3.5 w-3.5 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
      <span className="flex-1 min-w-0 truncate text-[12.5px]">{item.label}</span>
      {item.meta && <span className="text-[10px] text-muted-foreground font-mono">{item.meta}</span>}
      {item.shortcut && (
        <kbd className="text-[10px] font-mono text-muted-foreground border border-border rounded px-1.5 py-0.5">
          {item.shortcut}
        </kbd>
      )}
    </button>
  );
}
