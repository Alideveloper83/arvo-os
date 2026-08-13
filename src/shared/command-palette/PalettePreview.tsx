import { Command as CmdIcon } from "lucide-react";
import type { PaletteItem } from "./types";

export function PalettePreview({ current }: { current: PaletteItem | undefined }) {
  return (
    <aside className="hidden sm:flex flex-col border-l border-border bg-muted/20">
      {current ? (
        <div className="flex-1 p-4 overflow-y-auto">
          <div className="flex items-center gap-2 mb-2">
            <div className="grid h-8 w-8 place-items-center rounded-md bg-primary/10 text-primary">
              <current.icon className="h-4 w-4" />
            </div>
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">{current.kind}</span>
          </div>
          <h3 className="text-sm font-semibold leading-tight">{current.preview?.title ?? current.label}</h3>
          <p className="mt-1 text-[11.5px] text-muted-foreground leading-relaxed">
            {current.preview?.description ?? current.hint ?? "Press Enter to run."}
          </p>
          {current.preview?.body && <div className="mt-3">{current.preview.body}</div>}
          {current.shortcut && (
            <div className="mt-4 flex items-center gap-2 text-[10.5px] text-muted-foreground">
              <span>Shortcut</span>
              <kbd className="font-mono border border-border rounded px-1.5 py-0.5 bg-background">{current.shortcut}</kbd>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 grid place-items-center p-6 text-center">
          <div>
            <div className="mx-auto h-10 w-10 grid place-items-center rounded-full bg-muted mb-2">
              <CmdIcon className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-[11px] text-muted-foreground">Nothing to preview</p>
          </div>
        </div>
      )}
    </aside>
  );
}
