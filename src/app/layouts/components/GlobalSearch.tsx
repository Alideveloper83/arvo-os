import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import { initialProjects } from "@/domains/projects";
import { initialConversations } from "@/domains/workspace";

export function GlobalSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    if (!q.trim()) return [];
    const term = q.toLowerCase();
    const r: { kind: string; label: string; path: string }[] = [];
    initialProjects.forEach((p) => {
      if (p.name.toLowerCase().includes(term)) r.push({ kind: "Project", label: p.name, path: "/projects" });
    });
    initialConversations.forEach((c) => {
      if (c.title.toLowerCase().includes(term)) r.push({ kind: "Chat", label: c.title, path: "/workspace" });
    });
    ["Settings", "Notifications", "Profile"].forEach((s) => {
      if (s.toLowerCase().includes(term)) r.push({ kind: "Page", label: s, path: "/settings" });
    });
    return r.slice(0, 8);
  }, [q]);

  const navigate = useNavigate();

  return (
    <Popover open={open && q.length > 0} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search or jump to..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            className="h-8 w-full border-border/60 bg-muted/40 pl-8 pr-14 text-xs"
          />
          <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ⌘K
          </kbd>
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-[380px] p-1" align="start">
        {results.length === 0 ? (
          <div className="p-4 text-center text-xs text-muted-foreground">No results for "{q}"</div>
        ) : (
          <div className="space-y-0.5">
            {results.map((r, i) => (
              <button
                key={i}
                onClick={() => { navigate({ to: r.path }); setOpen(false); setQ(""); }}
                className="flex w-full items-center justify-between rounded px-2 py-2 text-left hover:bg-accent"
              >
                <span className="text-xs">{r.label}</span>
                <Badge variant="secondary" className="text-[10px] h-4 px-1.5">{r.kind}</Badge>
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
