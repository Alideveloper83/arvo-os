import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/shared/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import type { LinkedResource } from "@/app/read-models";
import { AGENT_GLYPH_LIBRARY, agentIdentity } from "@/app/read-models/agent-identity";
import {
  AGENT_ROLES, AGENT_STATUSES,
  type Agent, type AgentDraft, type AgentIconKey, type AgentRole, type AgentScope, type AgentStatus,
} from "../types/agent.types";
import { CAPABILITY_LIBRARY, SKILL_LIBRARY } from "../utils/format";

interface ProjectOption {
  id: string;
  name: string;
}

function ChipToggle({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-md border px-2 py-1 text-[11px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 ${
        active
          ? "border-primary/40 bg-primary/10 text-foreground"
          : "border-border bg-transparent text-muted-foreground hover:border-primary/25 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function Field({ label, htmlFor, optional, children }: { label: string; htmlFor?: string; optional?: boolean; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-xs">
        {label} {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </Label>
      {children}
    </div>
  );
}

/** Create/edit dialog for agents. Cancel is a no-op — nothing persists until "Create"/"Save". */
export function AgentDialog({ open, agent, defaultProjectId, projects, knowledgeOptions, memoryOptions, onSubmit, onDelete, onOpenChange }: {
  open: boolean;
  /** null → create mode; otherwise the agent being edited (fields prefill). */
  agent: Agent | null;
  /** Project to preselect when creating from a project context. */
  defaultProjectId?: string;
  projects: ProjectOption[];
  knowledgeOptions: LinkedResource[];
  memoryOptions: LinkedResource[];
  onSubmit: (draft: AgentDraft) => void;
  onDelete: (id: string) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [role, setRole] = useState<AgentRole>("Management");
  const [specialization, setSpecialization] = useState("");
  const [icon, setIcon] = useState<AgentIconKey>("clipboard");
  const [scope, setScope] = useState<AgentScope>("universal");
  const [projectId, setProjectId] = useState<string>("");
  const [status, setStatus] = useState<AgentStatus>("draft");
  const [capabilities, setCapabilities] = useState<Set<string>>(new Set());
  const [skills, setSkills] = useState<Set<string>>(new Set());
  const [knowledgeAccess, setKnowledgeAccess] = useState<Set<string>>(new Set());
  const [memoryAccess, setMemoryAccess] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    const initialScope: AgentScope = agent?.scope ?? (defaultProjectId ? "project" : "universal");
    setName(agent?.name ?? "");
    setDescription(agent?.description ?? "");
    setRole(agent?.role ?? "Management");
    setSpecialization(agent?.specialization ?? "");
    setIcon(agent?.icon ?? agentIdentity(agent?.role ?? "Management").defaultIcon);
    setScope(initialScope);
    setProjectId(agent?.projectId ?? defaultProjectId ?? projects[0]?.id ?? "");
    setStatus(agent?.status ?? "draft");
    setCapabilities(new Set(agent?.capabilities ?? []));
    setSkills(new Set(agent?.skills ?? []));
    setKnowledgeAccess(new Set(agent?.knowledgeAccess ?? []));
    setMemoryAccess(new Set(agent?.memoryAccess ?? []));
  }, [open, agent, defaultProjectId, projects]);

  const toggle = (set: Set<string>, apply: (s: Set<string>) => void, value: string) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    apply(next);
  };

  const changeProject = (nextId: string) => {
    setProjectId(nextId);
    // Access references are project-bound; keep only items that still belong.
    setKnowledgeAccess((prev) => new Set([...prev].filter((id) => knowledgeOptions.some((k) => k.id === id && k.projectId === nextId))));
    setMemoryAccess((prev) => new Set([...prev].filter((id) => memoryOptions.some((m) => m.id === id && m.projectId === nextId))));
  };

  const orderedCapabilities = useMemo(() => CAPABILITY_LIBRARY.filter((c) => capabilities.has(c)), [capabilities]);
  const orderedSkills = useMemo(() => SKILL_LIBRARY.filter((s) => skills.has(s)), [skills]);

  const canSubmit = name.trim() !== "" && (scope === "universal" || projectId !== "");

  const submit = () => {
    if (!canSubmit) return;
    onSubmit({
      name,
      description,
      role,
      specialization,
      icon,
      scope,
      projectId: scope === "project" ? projectId : undefined,
      status,
      capabilities: orderedCapabilities,
      skills: orderedSkills,
      knowledgeAccess: scope === "project" ? knowledgeOptions.filter((k) => knowledgeAccess.has(k.id)).map((k) => k.id) : [],
      memoryAccess: scope === "project" ? memoryOptions.filter((m) => memoryAccess.has(m.id)).map((m) => m.id) : [],
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">{agent ? "Edit Agent" : "New Agent"}</DialogTitle>
          <DialogDescription className="sr-only">Agent identity and capability setup</DialogDescription>
        </DialogHeader>

        <div className="max-h-[62vh] space-y-3 overflow-y-auto pr-1">
          <Field label="Name" htmlFor="agent-name">
            <Input id="agent-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Platform PM" className="h-8 text-sm" autoFocus />
          </Field>

          <Field label="Brief" htmlFor="agent-desc" optional>
            <Textarea id="agent-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="What this agent is responsible for." className="text-sm" />
          </Field>

          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Role">
              <Select value={role} onValueChange={(v) => setRole(v as AgentRole)}>
                <SelectTrigger className="h-8 text-sm" aria-label="Role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AGENT_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Specialization" htmlFor="agent-specialization" optional>
              <Input id="agent-specialization" value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="Roadmaps" className="h-8 text-sm" />
            </Field>
          </div>

          <Field label="Identity glyph">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Identity glyph">
              {AGENT_GLYPH_LIBRARY.map(({ key, Icon, label }) => {
                const active = icon === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    aria-label={label}
                    onClick={() => setIcon(key)}
                    className={`grid h-8 w-8 place-items-center rounded-md border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 ${
                      active ? "border-primary/50 bg-accent" : "border-border bg-card text-muted-foreground hover:border-primary/25 hover:text-foreground"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? agentIdentity(role).accent : ""}`} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="Scope">
            <div className="grid grid-cols-2 gap-1.5">
              {(["universal", "project"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={scope === s}
                  onClick={() => setScope(s)}
                  className={`rounded-md border p-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 ${
                    scope === s ? "border-primary/40 bg-primary/[0.06]" : "border-border bg-card hover:border-primary/25 hover:bg-accent/30"
                  }`}
                >
                  <span className="block text-[13px] font-medium capitalize">{s}</span>
                  <span className="block text-[10.5px] leading-snug text-muted-foreground">
                    {s === "universal" ? "Works across ArVO" : "Bound to one project"}
                  </span>
                </button>
              ))}
            </div>
            {scope === "project" && (
              <Select value={projectId} onValueChange={changeProject}>
                <SelectTrigger className="h-8 text-sm" aria-label="Project"><SelectValue placeholder="Choose a project" /></SelectTrigger>
                <SelectContent>
                  {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </Field>

          <Field label="Capabilities" optional>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Capabilities">
              {CAPABILITY_LIBRARY.map((c) => (
                <ChipToggle key={c} label={c} active={capabilities.has(c)} onClick={() => toggle(capabilities, setCapabilities, c)} />
              ))}
            </div>
          </Field>

          <Field label="Skills" optional>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Skills">
              {SKILL_LIBRARY.map((s) => (
                <ChipToggle key={s} label={s} active={skills.has(s)} onClick={() => toggle(skills, setSkills, s)} />
              ))}
            </div>
          </Field>

          {scope === "project" && (
            <>
              <Field label="Knowledge access" optional>
                {knowledgeOptions.filter((k) => k.projectId === projectId).length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">This project has no knowledge items yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Knowledge access">
                    {knowledgeOptions.filter((k) => k.projectId === projectId).map((k) => (
                      <ChipToggle key={k.id} label={k.title} active={knowledgeAccess.has(k.id)} onClick={() => toggle(knowledgeAccess, setKnowledgeAccess, k.id)} />
                    ))}
                  </div>
                )}
              </Field>
              <Field label="Memory access" optional>
                {memoryOptions.filter((m) => m.projectId === projectId).length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">This project has no memories yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Memory access">
                    {memoryOptions.filter((m) => m.projectId === projectId).map((m) => (
                      <ChipToggle key={m.id} label={m.title} active={memoryAccess.has(m.id)} onClick={() => toggle(memoryAccess, setMemoryAccess, m.id)} />
                    ))}
                  </div>
                )}
              </Field>
            </>
          )}

          <Field label="Status">
            <Select value={status} onValueChange={(v) => setStatus(v as AgentStatus)}>
              <SelectTrigger className="h-8 text-sm" aria-label="Status"><SelectValue /></SelectTrigger>
              <SelectContent>
                {AGENT_STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
              </SelectContent>
            </Select>
            {status === "draft" && !agent && (
              <p className="text-[11px] text-muted-foreground">New agents start as drafts — activate them when the setup is right.</p>
            )}
          </Field>
        </div>

        <DialogFooter className="mt-1 gap-2 border-t border-border/60 pt-4 sm:justify-between">
          {agent ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onDelete(agent.id)}
            >
              Delete
            </Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button size="sm" onClick={submit} disabled={!canSubmit}>
              {agent ? "Save" : "Create"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
