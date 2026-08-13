import { useState } from "react";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Brain } from "lucide-react";
import { memory, memoryDetails } from "../data/builder.mock";
import { SidePanel } from "./SidePanel";
import type { BuilderState } from "../hooks/useBuilderState";

function MemoryDialog({ category, onOpenChange }: { category: string | null; onOpenChange: () => void }) {
  const [q, setQ] = useState("");
  const items = category ? (memoryDetails[category] ?? []) : [];
  const filtered = items.filter(i => i.toLowerCase().includes(q.toLowerCase()));
  return (
    <Dialog open={!!category} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{category}</DialogTitle>
          <DialogDescription>Build memory · searchable log</DialogDescription>
        </DialogHeader>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="h-8 text-xs" />
        <div className="space-y-1 max-h-[50vh] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No matches</p>
          ) : filtered.map((it, i) => (
            <div key={i} className="rounded-md border border-border/60 bg-background/40 px-3 py-2 text-xs">{it}</div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onOpenChange}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BuildMemory({ state }: { state: BuilderState }) {
  const { memoryOpen, setMemoryOpen } = state;
  return (
    <>
      <SidePanel title="Build Memory" icon={Brain}>
        <div className="grid grid-cols-2 gap-1.5">
          {memory.map((m) => (
            <button key={m.label} onClick={() => setMemoryOpen(m.label)} className="text-left rounded-lg border border-border bg-background/60 p-2.5 hover:border-foreground/20 transition-colors">
              <m.icon className="h-3 w-3 text-muted-foreground" />
              <p className="mt-1.5 text-[11px] font-medium leading-tight">{m.label}</p>
              <p className="text-[10px] font-mono text-muted-foreground">{m.count}</p>
            </button>
          ))}
        </div>
      </SidePanel>
      <MemoryDialog category={memoryOpen} onOpenChange={() => setMemoryOpen(null)} />
    </>
  );
}
