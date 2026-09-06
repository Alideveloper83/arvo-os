import { Dialog, DialogContent } from "@/shared/ui/dialog";
import { ArrowUp, ArrowDown, CornerDownLeft, Command as CmdIcon } from "lucide-react";
import { useCommandPalette } from "./hooks/useCommandPalette";
import { PaletteSearchInput } from "./PaletteSearchInput";
import { PaletteResultList } from "./PaletteResultList";
import { PalettePreview } from "./PalettePreview";

export function CommandPalette() {
  const { open, setOpen, q, setQ, highlight, setHighlight, listRef, grouped, flat, current, run, onKeyDown } =
    useCommandPalette();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="p-0 gap-0 overflow-hidden max-w-[860px] w-[calc(100vw-2rem)] rounded-xl border-border/80 shadow-2xl"
        onKeyDown={onKeyDown}
      >
        <PaletteSearchInput q={q} setQ={setQ} />

        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_260px] max-h-[70vh] sm:max-h-[520px]">
          <PaletteResultList
            listRef={listRef}
            grouped={grouped}
            flat={flat}
            highlight={highlight}
            q={q}
            setHighlight={setHighlight}
            run={run}
          />
          <PalettePreview current={current} />
        </div>

        <div className="border-t border-border px-3 py-2 flex items-center justify-between text-[10px] text-muted-foreground bg-muted/30">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><ArrowUp className="h-2.5 w-2.5" /><ArrowDown className="h-2.5 w-2.5" /> navigate</span>
            <span className="inline-flex items-center gap-1"><CornerDownLeft className="h-2.5 w-2.5" /> select</span>
            <span className="hidden sm:inline">esc close</span>
          </div>
          <span className="font-mono inline-flex items-center gap-1"><CmdIcon className="h-2.5 w-2.5" />K</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
