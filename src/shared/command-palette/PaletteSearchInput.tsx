import { Search } from "lucide-react";
import { Input } from "@/shared/ui/input";

export function PaletteSearchInput({ q, setQ }: { q: string; setQ: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
      <Search className="h-4 w-4 text-muted-foreground shrink-0" />
      <Input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search anything…"
        className="border-0 shadow-none focus-visible:ring-0 h-8 px-0 text-sm bg-transparent"
      />
      <kbd className="hidden sm:inline-flex text-[10px] font-mono text-muted-foreground border border-border rounded px-1.5 py-0.5">esc</kbd>
    </div>
  );
}
