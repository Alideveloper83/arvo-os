import { useCallback, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { pickById, type LinkedTask } from "@/app/read-models";
import { useProjects } from "@/domains/projects";
import { AGENT_ROLES, AGENT_STATUSES, type Agent, type AgentStatus } from "../types/agent.types";
import { matchesAgent } from "../state/agent-store";
import { AgentRow } from "./AgentRow";
import { SectionLabel } from "@/shared/components/section-label";

type StatusFilter = "ALL" | AgentStatus;
type ScopeFilter = "ALL" | "universal" | "project";

const statusRank: Record<AgentStatus, number> = { active: 0, idle: 1, paused: 2, draft: 3 };

/** Shared group key for project agents whose project no longer exists. */
const UNASSIGNED_GROUP = "__unassigned__";

/**
 * The roster itself: summary band, instant filters, and the directory rows.
 * Shared by the global Agent Center (grouped by scope) and the project view
 * (flat, pre-filtered by projectId — isolation lives in the caller's filter).
 */
export function AgentDirectory({
  agents,
  tasks,
  grouped,
  query,
  onOpen,
  onEdit,
  onTogglePause,
  onDelete,
  onAdd,
}: {
  agents: Agent[];
  tasks: LinkedTask[];
  /** Group rows into Universal + per-project sections (global view). */
  grouped: boolean;
  query: string;
  onOpen: (agent: Agent) => void;
  onEdit: (agent: Agent) => void;
  onTogglePause: (agent: Agent) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("ALL");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [projectFilter, setProjectFilter] = useState<string>("ALL");

  const projects = useProjects();
  const projectNames = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);
  const workloadOf = useMemo(() => {
    return (agent: Agent) => {
      const assigned = pickById(tasks, agent.assignedTaskIds);
      return {
        open: assigned.filter((t) => !t.done).length,
        done: assigned.filter((t) => t.done).length,
      };
    };
  }, [tasks]);

  const roles = useMemo(() => Array.from(new Set(agents.map((a) => a.role))), [agents]);
  const projectsWithAgents = useMemo(
    () => Array.from(new Set(agents.map((a) => a.projectId).filter((p): p is string => !!p))),
    [agents],
  );

  // Agents whose project was deleted share one "Unassigned" group instead of one
  // group per dead id — an internal id must never surface as a heading.
  const groupKeyOf = useCallback(
    (agent: Agent) =>
      agent.scope === "universal"
        ? "universal"
        : agent.projectId && projectNames.has(agent.projectId)
          ? agent.projectId
          : UNASSIGNED_GROUP,
    [projectNames],
  );
  const groupOrder = useMemo(
    () => Array.from(new Set(["universal", ...agents.map(groupKeyOf)])),
    [agents, groupKeyOf],
  );

  const searching = query.trim() !== "";
  const filtersActive =
    statusFilter !== "ALL" ||
    scopeFilter !== "ALL" ||
    roleFilter !== "ALL" ||
    projectFilter !== "ALL";

  const filtered = useMemo(() => {
    const list = agents.filter(
      (a) =>
        (statusFilter === "ALL" || a.status === statusFilter) &&
        (scopeFilter === "ALL" || a.scope === scopeFilter) &&
        (roleFilter === "ALL" || a.role === roleFilter) &&
        (projectFilter === "ALL" || a.projectId === projectFilter) &&
        matchesAgent(a, query),
    );
    return [...list].sort(
      (x, y) => statusRank[x.status] - statusRank[y.status] || x.name.localeCompare(y.name),
    );
  }, [agents, statusFilter, scopeFilter, roleFilter, projectFilter, query]);

  const counts = useMemo(() => {
    const c: Record<AgentStatus, number> = { active: 0, idle: 0, paused: 0, draft: 0 };
    for (const a of agents) c[a.status] += 1;
    return c;
  }, [agents]);

  const showGroups = grouped && !searching && !filtersActive;
  const clearFilters = () => {
    setStatusFilter("ALL");
    setScopeFilter("ALL");
    setRoleFilter("ALL");
    setProjectFilter("ALL");
  };

  const rowFor = (agent: Agent) => (
    <AgentRow
      key={agent.id}
      agent={agent}
      workload={workloadOf(agent)}
      projectName={
        agent.scope === "project" ? (projectNames.get(agent.projectId ?? "") ?? "Unassigned") : null
      }
      onOpen={onOpen}
      onEdit={onEdit}
      onTogglePause={onTogglePause}
      onDelete={onDelete}
    />
  );

  if (agents.length === 0) {
    return (
      <div className="border-y border-border/50 py-12 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Agents
        </p>
        <p className="mt-2 text-sm font-medium">No agents yet.</p>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          Assign specialists here, and their work, context and history gather in one roster.
        </p>
        <Button size="sm" className="mt-4 h-8 gap-1.5" onClick={onAdd}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add first agent
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Roster summary — stacked counts, the active one carries the live pulse. */}
      <div className="flex items-center gap-3 border-y border-border/50 py-3">
        <div className="flex divide-x divide-border/60">
          <BandStat value={agents.length} label="Agents" />
          {AGENT_STATUSES.map((s) => (
            <BandStat
              key={s}
              value={counts[s]}
              label={
                s === "active"
                  ? "Active"
                  : s === "idle"
                    ? "Idle"
                    : s === "paused"
                      ? "Paused"
                      : "Draft"
              }
              live={s === "active"}
            />
          ))}
        </div>
      </div>

      {/* Filters — instant, no reload. */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
          {(["ALL", ...AGENT_STATUSES] as StatusFilter[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`h-7 rounded-md px-2.5 text-xs capitalize transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 ${
                statusFilter === s
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              }`}
            >
              {s === "ALL" ? "All" : s}
            </button>
          ))}
        </div>
        {grouped && (
          <div className="flex flex-wrap items-center gap-1.5">
            <Select value={scopeFilter} onValueChange={(v) => setScopeFilter(v as ScopeFilter)}>
              <SelectTrigger className="h-7 w-[118px] text-xs" aria-label="Filter by scope">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All scopes</SelectItem>
                <SelectItem value="universal">Universal</SelectItem>
                <SelectItem value="project">Project</SelectItem>
              </SelectContent>
            </Select>
            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger className="h-7 w-[150px] text-xs" aria-label="Filter by project">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All projects</SelectItem>
                {/* Dead project ids are never offered as a filter — they only surface as "Unassigned". */}
                {projectsWithAgents
                  .filter((p) => projectNames.has(p))
                  .map((p) => (
                    <SelectItem key={p} value={p}>
                      {projectNames.get(p)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="h-7 w-[126px] text-xs" aria-label="Filter by role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All roles</SelectItem>
            {(roles.length === AGENT_ROLES.length ? AGENT_ROLES : roles).map((r) => (
              <SelectItem key={r} value={r}>
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(filtersActive || searching) && (
          <button
            type="button"
            className="h-7 rounded-md px-2 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
            onClick={() => {
              clearFilters();
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {searching && (
        <div className="animate-fade-up border-y border-border/50 py-2" role="status">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Search results
          </p>
          <p className="mt-0.5 text-[13px]">
            {filtered.length} {filtered.length === 1 ? "agent" : "agents"} matching "{query.trim()}"
          </p>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="border-y border-border/50 py-10 text-center">
          <p className="text-sm font-medium">No agents match.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try another word, or adjust the filters.
          </p>
        </div>
      ) : showGroups ? (
        <div className="space-y-5">
          {groupOrder.map((key) => {
            const groupAgents = filtered.filter((a) => groupKeyOf(a) === key);
            if (groupAgents.length === 0) return null;
            const label =
              key === "universal" ? "Universal agents" : (projectNames.get(key) ?? "Unassigned");
            return (
              <section
                key={key}
                aria-label={key === "universal" ? "Universal agents" : `Agents for ${label}`}
              >
                <SectionLabel count={groupAgents.length}>{label}</SectionLabel>
                <ul className="mt-1.5 divide-y divide-border/50">{groupAgents.map(rowFor)}</ul>
              </section>
            );
          })}
        </div>
      ) : (
        <ul className="divide-y divide-border/50">{filtered.map(rowFor)}</ul>
      )}
    </div>
  );
}

function BandStat({ value, label, live }: { value: number; label: string; live?: boolean }) {
  return (
    <div className="px-4 first:pl-0">
      <p className="text-[13px] font-semibold leading-tight tabular-nums">{value}</p>
      <p className="mt-0.5 flex items-center gap-1 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
        {live && value > 0 && (
          <span
            className="h-1.5 w-1.5 animate-pulse rounded-full bg-success motion-reduce:animate-none"
            aria-hidden="true"
          />
        )}
        {label}
      </p>
    </div>
  );
}
