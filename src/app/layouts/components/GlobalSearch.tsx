import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import { useProjects } from "@/domains/projects";
import {
  conversationWorkHash,
  conversationWorkPath,
  searchConversations,
  useRecentConversations,
} from "@/app/read-models";

export function GlobalSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const projects = useProjects();
  const chats = useRecentConversations();

  const results = useMemo(() => {
    if (!q.trim()) return [];
    const term = q.toLowerCase();
    const r: { kind: string; label: string; path: string; hash?: string; hint?: string }[] = [];
    projects.forEach((p) => {
      if (p.name.toLowerCase().includes(term)) r.push({ kind: "Project", label: p.name, path: `/projects/${p.id}` });
    });
    // Same matcher as the rail: title or any message body, in rail order.
    searchConversations(chats, q).forEach(({ conversation: c, snippet }) => {
      r.push({
        kind: "Chat",
        label: c.title,
        path: conversationWorkPath(c),
        hash: conversationWorkHash(c),
        hint: snippet,
      });
    });
    [
      { label: "Settings", path: "/settings" },
      { label: "Notifications", path: "/notifications" },
      { label: "Profile", path: "/profile" },
    ].forEach((s) => {
      if (s.label.toLowerCase().includes(term)) r.push({ kind: "Page", label: s.label, path: s.path });
    });
    return r.slice(0, 8);
  }, [q, projects, chats]);

  const navigate = useNavigate();

  return (
    <Popover open={open && q.length > 0} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search or jump to..."
            aria-label="Search projects, chats and pages"
            value={q}
            onChange={(e) => { setQ(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            className="h-8 w-full border-border/60 bg-muted/40 pl-8 pr-3 text-xs"
          />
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
                onClick={() => { navigate(r.hash ? { to: r.path, hash: r.hash } : { to: r.path }); setOpen(false); setQ(""); }}
                className="flex w-full items-center justify-between gap-3 rounded px-2 py-2 text-left hover:bg-accent"
              >
                <span className="min-w-0">
                  <span className="block truncate text-xs">{r.label}</span>
                  {r.hint && (
                    <span className="block truncate text-[10px] text-muted-foreground">
                      {r.hint}
                    </span>
                  )}
                </span>
                <Badge variant="secondary" className="shrink-0 h-4 px-1.5 text-[10px]">
                  {r.kind}
                </Badge>
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
