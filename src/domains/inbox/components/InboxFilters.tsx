import { Search } from "lucide-react";
import type { ActivityDomain } from "@/app/read-models";
import { domainLabels } from "../data/inbox.ui";

const TABS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "attention", label: "Needs attention" },
] as const;

export function InboxFilters({
  q,
  tab,
  domain,
  projectId,
  counts,
  availableDomains,
  projects,
  onQueryChange,
  onTabChange,
  onDomainChange,
  onProjectChange,
}: {
  q: string;
  tab: (typeof TABS)[number]["id"];
  domain: ActivityDomain | "all";
  projectId: string;
  counts: Record<(typeof TABS)[number]["id"], number>;
  availableDomains: ActivityDomain[];
  projects: { id: string; name: string }[];
  onQueryChange: (value: string) => void;
  onTabChange: (value: (typeof TABS)[number]["id"]) => void;
  onDomainChange: (value: ActivityDomain | "all") => void;
  onProjectChange: (value: string) => void;
}) {
  return (
    <div className="border-b border-border px-4 py-2.5 sm:px-6">
      <div className="mx-auto flex w-full max-w-[920px] flex-wrap items-center gap-x-2 gap-y-2">
        <div className="relative min-w-0 grow basis-44 sm:max-w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search activity…"
            aria-label="Search activity"
            className="h-7 w-full rounded-md border border-border bg-card pl-8 pr-2 text-[11.5px] placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          />
        </div>
        <div className="flex items-center gap-1" role="tablist" aria-label="Inbox filters">
          {TABS.map((item) => (
            <button
              key={item.id}
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => onTabChange(item.id)}
              className={`shrink-0 rounded-md px-2 py-1 text-[11px] transition-colors ${tab === item.id ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent/50"}`}
            >
              {item.label}
              {counts[item.id] > 0 && (
                <span className="ml-1 font-mono text-[10px] tabular-nums opacity-60">
                  {counts[item.id]}
                </span>
              )}
            </button>
          ))}
        </div>
        <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />
        <div className="flex flex-wrap items-center gap-1">
          <button
            onClick={() => onDomainChange("all")}
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] transition-colors ${domain === "all" ? "border-primary/40 bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-accent/50"}`}
          >
            All domains
          </button>
          {availableDomains.map((item) => (
            <button
              key={item}
              onClick={() => onDomainChange(domain === item ? "all" : item)}
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] transition-colors ${domain === item ? "border-primary/40 bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-accent/50"}`}
            >
              {domainLabels[item]}
            </button>
          ))}
        </div>
        <select
          value={projectId}
          onChange={(event) => onProjectChange(event.target.value)}
          aria-label="Filter by project"
          className="ml-auto h-7 shrink-0 rounded-md border border-border bg-card px-2 text-[11px] text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <option value="all">All projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
