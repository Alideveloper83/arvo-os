import { Search, LayoutGrid, Rows3 } from "lucide-react";
import { Input } from "@/shared/ui/input";
import type { Project } from "../types/project.types";
import type { StatusFilter } from "../hooks/useProjectsState";

const statusFilters: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "planning", label: "Planning" },
  { id: "paused", label: "Paused" },
  { id: "shipped", label: "Shipped" },
  { id: "archived", label: "Archived" },
];

export function ProjectsToolbar({
  q, setQ, status, setStatus, counts, view, setView,
}: {
  q: string;
  setQ: (v: string) => void;
  status: StatusFilter;
  setStatus: (v: StatusFilter) => void;
  counts: Record<string, number>;
  view: "grid" | "list";
  setView: (v: "grid" | "list") => void;
}) {
  return (
    <div className="sticky top-12 z-20 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-2.5 flex items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects…" className="h-8 pl-8 text-xs" />
        </div>
        <div className="flex gap-0.5 overflow-x-auto ml-1">
          {statusFilters.map((f) => (
            <button
              key={f.id}
              onClick={() => setStatus(f.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-md transition-colors ${
                status === f.id ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }`}
            >
              {f.label}
              <span className="text-[9.5px] font-mono opacity-70 tabular-nums">{counts[f.id as keyof typeof counts]}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1 rounded-md border border-border p-0.5">
          <button
            onClick={() => setView("grid")}
            className={`grid h-6 w-6 place-items-center rounded ${view === "grid" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            title="Grid view"
          >
            <LayoutGrid className="h-3 w-3" />
          </button>
          <button
            onClick={() => setView("list")}
            className={`grid h-6 w-6 place-items-center rounded ${view === "list" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            title="List view"
          >
            <Rows3 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

export type { Project };
