import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { pickById, useLinkedKnowledge, useLinkedMemory, useLinkedTasks } from "@/app/read-models";
import { useProjects } from "@/domains/projects";
import { useAgents } from "../hooks/useAgents";
import { statusNote } from "../state/agent-store";
import type { Agent, AgentDraft } from "../types/agent.types";
import { AgentDetailSheet } from "./AgentDetailSheet";
import { AgentDialog } from "./AgentDialog";
import { AgentDirectory } from "./AgentDirectory";

/**
 * The agents workspace engine: roster state, search, directory, drawer and
 * dialog wiring. Shared by the global Agent Center (all scopes, grouped) and
 * the project view (strictly that project's agents, flat).
 */
export function AgentWorkspace({ projectId, grouped, title, subtitle, container }: {
  /** When set, only this project's agents are visible — universal agents never leak in. */
  projectId?: string;
  grouped: boolean;
  title: string;
  subtitle: ReactNode;
  /** Page wrapper styling differs between the global route and the project shell. */
  container: "global" | "project";
}) {
  const board = useAgents();
  const linkedTasks = useLinkedTasks();
  const linkedKnowledge = useLinkedKnowledge();
  const linkedMemory = useLinkedMemory();

  const [query, setQuery] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Agent | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const dialogOpen = creating || editing !== null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) return;
      if (dialogOpen) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialogOpen]);

  const visible = useMemo(
    () => (projectId ? board.agents.filter((a) => a.projectId === projectId) : board.agents),
    [board.agents, projectId],
  );

  const detail = detailId ? board.agents.find((a) => a.id === detailId) ?? null : null;

  const projects = useProjects();
  const projectNames = useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects],
  );
  // Stable identity: the dialog's prefill effect must not re-run mid-typing.
  const projectOptions = useMemo(
    () => projects.filter((p) => !p.archived).map((p) => ({ id: p.id, name: p.name })),
    [projects],
  );

  const handleSubmit = async (draft: AgentDraft) => {
    if (editing) {
      const nextStatus = draft.status ?? editing.status;
      const note = nextStatus !== editing.status ? statusNote[nextStatus] : "Agent updated";
      if (await board.update(editing.id, draft, note)) setEditing(null);
    } else {
      if (await board.create(draft)) setCreating(false);
    }
  };

  const removeAgent = async (id: string) => {
    if (!(await board.remove(id))) return;
    if (detailId === id) setDetailId(null);
    if (editing?.id === id) setEditing(null);
    setCreating(false);
  };

  const togglePause = (agent: Agent) => {
    board.setStatus(agent.id, agent.status === "active" ? "paused" : "active");
  };

  const wrapper = container === "global"
    ? "mx-auto max-w-5xl space-y-6 px-4 pb-8 pt-8 sm:px-6 lg:px-8"
    : "mx-auto max-w-5xl space-y-6 pb-6";

  return (
    <div className={wrapper}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className={`font-display font-semibold tracking-tight ${container === "global" ? "text-xl" : "text-lg"}`}>{title}</h1>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-0.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search agents..."
              aria-label="Search agents"
              className="h-8 w-36 pl-8 text-sm md:w-52"
            />
          </div>
          <Button size="sm" className="h-8 gap-1.5" onClick={() => setCreating(true)}>
            <Plus className="h-3.5 w-3.5" /> New Agent
          </Button>
        </div>
      </div>

      <AgentDirectory
        agents={visible}
        tasks={linkedTasks}
        grouped={grouped}
        query={query}
        onOpen={(a) => setDetailId(a.id)}
        onEdit={setEditing}
        onTogglePause={togglePause}
        onDelete={removeAgent}
        onAdd={() => setCreating(true)}
      />

      <AgentDialog
        open={dialogOpen}
        agent={editing}
        defaultProjectId={projectId}
        projects={projectOptions}
        knowledgeOptions={linkedKnowledge}
        memoryOptions={linkedMemory}
        onSubmit={handleSubmit}
        onDelete={removeAgent}
        onOpenChange={(open) => {
          if (!open) {
            setCreating(false);
            setEditing(null);
          }
        }}
      />

      <AgentDetailSheet
        agent={detail}
        projectName={detail?.projectId ? projectNames.get(detail.projectId) ?? null : null}
        projects={projectOptions}
        tasks={detail ? pickById(linkedTasks, detail.assignedTaskIds) : []}
        knowledge={detail ? pickById(linkedKnowledge, detail.knowledgeAccess) : []}
        memory={detail ? pickById(linkedMemory, detail.memoryAccess) : []}
        onClose={() => setDetailId(null)}
        onEdit={() => {
          if (detail) setEditing(detail);
        }}
        onMove={async (targetId) => {
          if (!detail) return;
          if (await board.update(detail.id, { projectId: targetId }, "Reassigned to another project")) {
            setDetailId(null);
          }
        }}
        onTogglePause={() => {
          if (detail) togglePause(detail);
        }}
        onDelete={() => {
          if (detail) removeAgent(detail.id);
        }}
      />
    </div>
  );
}
