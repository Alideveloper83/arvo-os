import { createRevisionedDoc, isBrowser, readJSON, storageKeys } from "@/infrastructure/persistence";
import { notifyStorageConflict } from "@/shared/state/storage-conflict";
import { notifyStorageFailure } from "@/shared/state/storage-failure";
import { seedAgents } from "@/domains/agents/data/agents.mock";
import type { Agent } from "@/domains/agents/types/agent.types";
import { seedKnowledge } from "@/domains/knowledge/data/knowledge.mock";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
import { seedMemory } from "@/domains/memory/data/memory.mock";
import { normalizeMemory } from "@/domains/memory/state/memory-store";
import type { MemoryItem } from "@/domains/memory/types/memory.types";
import { seedTasks } from "@/domains/tasks/data/tasks.mock";
import type { Task } from "@/domains/tasks/types/task.types";
import { initialProjects, RETIRED_DEMO_SEEDS } from "../data/projects.mock";
import type { Project } from "../types/project.types";

/**
 * The single authoritative Project Registry for the whole application.
 *
 * One persisted document (`arvo:project-registry`) holds every project record
 * with its sub-entity collections embedded — tasks, documents (knowledge),
 * memories, agents, plus reserved sprints/milestones/integrations — together
 * with the project-independent agent pool and an orphan bag for entities whose
 * project was deleted. Nothing about a project lives in a second store:
 * screens, read models and the search/palette surfaces all derive from the one
 * registry snapshot, so a mutation anywhere updates every consumer at once.
 *
 * Write-first commit: a mutation only reaches memory when it persisted, so a
 * storage failure is a visible no-op — never a false success.
 *
 * Cross-tab integrity: the registry is one whole document, so a tab holding a
 * stale copy would silently delete whatever another tab wrote. Every commit is
 * a compare-and-swap against the document's revision; on a conflict the newer
 * document is adopted and this store's own mutation re-applied over it, and
 * `storage` events pull other tabs' writes in live. Nothing is merged blindly.
 */

export interface ProjectRecord extends Project {
  tasks: Task[];
  documents: KnowledgeItem[];
  memories: MemoryItem[];
  agents: Agent[];
  /** Reserved for sprint/milestone/integration surfaces — no UI owns these yet. */
  sprints: unknown[];
  milestones: unknown[];
  integrations: unknown[];
}

export type EntityCollection = "tasks" | "documents" | "memories" | "agents";

type CollectionItem = {
  tasks: Task;
  documents: KnowledgeItem;
  memories: MemoryItem;
  agents: Agent;
};

export interface OrphanBag {
  tasks: Task[];
  documents: KnowledgeItem[];
  memories: MemoryItem[];
  agents: Agent[];
}

export interface RegistryState {
  version: 1;
  projects: ProjectRecord[];
  /** Agents with `scope: "universal"` — they belong to no project. */
  universalAgents: Agent[];
  /** Kept after their project is deleted; visible in global views only. */
  orphans: OrphanBag;
}

export type CollectionUpdater<K extends EntityCollection> =
  | CollectionItem[K][]
  | ((prev: CollectionItem[K][]) => CollectionItem[K][]);

const UNIFIED_KEY = storageKeys.projects.unified;

/**
 * `true` when this tab produced the change, `false` when the document was
 * adopted from elsewhere (a compare-and-swap conflict or another tab's
 * `storage` write). Subscribers that publish an effect of a transition — the
 * local task-completion notification — act only on a local commit, otherwise a
 * tab that was frozen while the change happened republishes it as its own.
 */
type Listener = (local: boolean) => void;

const listeners = new Set<Listener>();

const isArray = (v: unknown): v is unknown[] => Array.isArray(v);

function emptyBag(): OrphanBag {
  return { tasks: [], documents: [], memories: [], agents: [] };
}

/** Stored agents may predate model fields — guarantee every array exists so read models never crash. */
function normalizeAgent(raw: unknown): Agent | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Partial<Agent> & Record<string, unknown>;
  if (typeof a.id !== "string") return null;
  const arr = <T>(v: unknown): T[] => (isArray(v) ? (v as T[]) : []);
  return {
    ...(a as Agent),
    capabilities: arr(a.capabilities),
    skills: arr(a.skills),
    assignedTaskIds: arr(a.assignedTaskIds),
    knowledgeAccess: arr(a.knowledgeAccess),
    memoryAccess: arr(a.memoryAccess),
    activity: arr(a.activity),
  };
}

const normalizeAgents = (raw: unknown): Agent[] =>
  (isArray(raw) ? raw : []).map(normalizeAgent).filter((a): a is Agent => a !== null);

/** Meta → full record; v1 `{ total, done }` task metadata is dropped here. */
function toRecord(meta: Project): ProjectRecord {
  return {
    ...meta,
    tasks: [],
    documents: [],
    memories: [],
    agents: [],
    sprints: [],
    milestones: [],
    integrations: [],
  };
}

function parseRecord(raw: unknown): ProjectRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string" || typeof r.name !== "string" || typeof r.description !== "string") {
    return null;
  }
  const { tasks: legacyTasks, ...meta } = r;
  const isV2Tasks = isArray(legacyTasks);
  return {
    ...(meta as unknown as Project),
    tasks: isV2Tasks ? (legacyTasks as Task[]) : [],
    documents: isArray(r.documents) ? (r.documents as KnowledgeItem[]) : [],
    memories: normalizeMemory(isArray(r.memories) ? r.memories : []),
    agents: normalizeAgents(r.agents),
    sprints: isArray(r.sprints) ? (r.sprints as unknown[]) : [],
    milestones: isArray(r.milestones) ? (r.milestones as unknown[]) : [],
    integrations: isArray(r.integrations) ? (r.integrations as unknown[]) : [],
  };
}

function parseState(raw: unknown): RegistryState | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  if (!isArray(s.projects)) return null;
  const projects = s.projects.map(parseRecord).filter((r): r is ProjectRecord => r !== null);
  const bag = (s.orphans ?? {}) as Record<string, unknown>;
  return {
    version: 1,
    projects,
    universalAgents: normalizeAgents(s.universalAgents),
    orphans: {
      tasks: isArray(bag.tasks) ? (bag.tasks as Task[]) : [],
      documents: isArray(bag.documents) ? (bag.documents as KnowledgeItem[]) : [],
      memories: normalizeMemory(isArray(bag.memories) ? bag.memories : []),
      agents: normalizeAgents(bag.agents),
    },
  };
}

/** Group loose entity lists into a registry by their `projectId`/`scope`. */
function assemble(metas: Project[], entities: { tasks: Task[]; documents: KnowledgeItem[]; memories: MemoryItem[]; agents: Agent[] }): RegistryState {
  const projects = metas.map(toRecord);
  const byId = new Map(projects.map((record) => [record.id, record]));
  const orphans = emptyBag();
  const universalAgents: Agent[] = [];
  for (const task of entities.tasks) {
    (byId.get(task.projectId)?.tasks ?? orphans.tasks).push(task);
  }
  for (const item of entities.documents) {
    (byId.get(item.projectId)?.documents ?? orphans.documents).push(item);
  }
  for (const item of entities.memories) {
    (byId.get(item.projectId)?.memories ?? orphans.memories).push(item);
  }
  for (const agent of entities.agents) {
    if (agent.scope === "universal") universalAgents.push(agent);
    else {
      const record = agent.projectId ? byId.get(agent.projectId) : undefined;
      (record ? record.agents : orphans.agents).push(agent);
    }
  }
  return { version: 1, projects, universalAgents, orphans };
}

const seedEntities = () => ({
  tasks: seedTasks,
  documents: seedKnowledge,
  memories: normalizeMemory(seedMemory),
  agents: seedAgents,
});

/** Server/hydration fallback — built once, referentially stable. */
const serverState: RegistryState = assemble(initialProjects, seedEntities());

let state: RegistryState = serverState;
let loaded = false;

const doc = createRevisionedDoc<RegistryState>(UNIFIED_KEY, parseState);

/**
 * One-time migration from the 004.9A shape: the v1 project-meta registry plus
 * four flat entity keys. Runs only when the unified key is absent; legacy keys
 * are kept untouched as a read bridge. Deleted v1 seeds are not resurrected.
 */
function migrateFromLegacy(): RegistryState {
  const v1 = readJSON<unknown>(storageKeys.projects.registry, null);
  const created = readJSON<Project[]>(storageKeys.projects.created, []);
  const metas: Project[] = isArray(v1)
    ? v1.map((item) => {
        if (!item || typeof item !== "object") return null;
        const { tasks: _meta, ...rest } = item as Record<string, unknown>;
        return typeof rest.id === "string" ? (rest as unknown as Project) : null;
      }).filter((p): p is Project => p !== null)
    : [
        ...created,
        ...initialProjects.filter((seed) => !created.some((item) => item.id === seed.id)),
      ];
  return assemble(metas, {
    tasks: readJSON(storageKeys.tasks.board, seedTasks),
    documents: readJSON(storageKeys.knowledge.items, seedKnowledge),
    memories: normalizeMemory(readJSON(storageKeys.memory.items, seedMemory)),
    agents: normalizeAgents(readJSON(storageKeys.agents.roster, seedAgents)),
  });
}

/**
 * Demo data retired in favour of the single sample project. The registry only
 * adopts the seeds on the very first load, so shrinking the seed lists cannot
 * reach a browser that already persisted them — the prune runs over the loaded
 * document and drops each retired record with its embedded entities (cascade:
 * this is sample data, never a user project) plus any loose orphan still
 * pointing at a retired id. Created projects carry generated uuids, so an
 * id-listed prune cannot match one, and the prune is idempotent: once saved, no
 * retired id remains to match on the next load.
 */
function pruneRetiredDemoData(next: RegistryState): RegistryState {
  const ids = new Set<string>(RETIRED_DEMO_SEEDS.projectIds);
  if (!next.projects.some((project) => ids.has(project.id))) return next;
  const loose = <T extends { projectId?: string }>(items: T[]) =>
    items.filter((item) => !ids.has(item.projectId ?? ""));
  return {
    ...next,
    projects: next.projects.filter((project) => !ids.has(project.id)),
    orphans: {
      tasks: loose(next.orphans.tasks),
      documents: loose(next.orphans.documents),
      memories: loose(next.orphans.memories),
      agents: loose(next.orphans.agents),
    },
  };
}

/** Hoisted accessor so other stores can recognise the retired demo seeds. */
export function retiredDemoSeeds(): typeof RETIRED_DEMO_SEEDS {
  return RETIRED_DEMO_SEEDS;
}

function ensureLoaded(): void {
  if (loaded || !isBrowser()) return;
  state = pruneRetiredDemoData(doc.load() ?? migrateFromLegacy());
  loaded = true;
  // Bootstrap write — establishes the document and its revision for later compare-and-swap.
  doc.save(state);
}

function emit(local: boolean): void {
  listeners.forEach((listener) => listener(local));
}

/**
 * A mutation expressed over the document it will land on. Return `null` when
 * the change does not apply (unknown id) and the same object to decline; either
 * way nothing is written.
 */
type RegistryTransform = (prev: RegistryState) => RegistryState | null;

/**
 * Why the most recent `commit` failed, kept so a caller that only sees a
 * boolean can tell "storage refused this write" from "another tab won". The
 * conflict notice is raised inside `commit`; the storage notice is not, because
 * the surfaces that own their copy (project rename, delete, pin) toast it from
 * their own branch and must not be doubled.
 */
export type WriteFailure = "storage" | "conflict";
let lastFailure: WriteFailure | null = null;

/** Commit once; on a cross-tab conflict adopt the newer document and retry the same transform. */
function commit(transform: RegistryTransform): boolean {
  ensureLoaded();
  lastFailure = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const next = transform(state);
    if (next == null) return false;
    if (next === state) return true;
    const result = doc.save(next);
    if (result.status === "ok") {
      state = next;
      emit(true);
      return true;
    }
    // Storage failure: write-first, so memory keeps the last persisted truth.
    if (result.status === "error") {
      lastFailure = "storage";
      return false;
    }
    // Another tab advanced the document — adopt it, then re-apply over the newer truth.
    if (result.latest == null) break;
    state = result.latest;
    emit(false);
  }
  lastFailure = "conflict";
  notifyStorageConflict();
  return false;
}

// A write from another tab lands here: adopt it so every open surface converges.
doc.subscribeExternal(() => {
  if (!loaded) return;
  const { value, stale } = doc.current();
  if (!stale || value == null) return;
  state = value;
  emit(false);
});

ensureLoaded();

export function subscribeRegistry(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getRegistry(): RegistryState {
  ensureLoaded();
  return state;
}

/** Stable snapshot for SSR/hydration (`useSyncExternalStore`). */
export function getServerRegistry(): RegistryState {
  return serverState;
}

export function findRecord(id: string): ProjectRecord | undefined {
  return getRegistry().projects.find((project) => project.id === id);
}

/* ------------------------------------------------------------------ */
/* Project meta — legacy-compatible surface                             */
/* ------------------------------------------------------------------ */

export function getProjects(): ProjectRecord[] {
  return getRegistry().projects;
}

export function getServerProjects(): ProjectRecord[] {
  return serverState.projects;
}

export function findProject(id: string): ProjectRecord | undefined {
  return findRecord(id);
}

export type ProjectDraftOverrides = Partial<
  Pick<Project, "name" | "description" | "icon" | "category" | "visibility" | "aiActive" | "lastAiActivity">
>;

/** Canonical blank-project shape used by every quick-create surface. */
export function newProjectDraft(overrides: ProjectDraftOverrides = {}): Project {
  return {
    id: crypto.randomUUID(),
    name: overrides.name ?? "Untitled project",
    description: overrides.description ?? "No description yet.",
    progress: 0,
    status: "planning",
    health: "healthy",
    updatedAt: "just now",
    lastOpened: "just now",
    lastAiActivity: overrides.lastAiActivity ?? "—",
    aiActive: overrides.aiActive ?? false,
    icon: overrides.icon ?? "🚀",
    category: overrides.category ?? "personal",
    visibility: (overrides.visibility ?? "private") as Project["visibility"],
    createdAt: new Date().toISOString(),
    velocity: 0,
    stage: "Discovery",
    currentTask: "Define scope",
    resumeAction: "Continue setup",
  };
}

/** Upsert — new records enter at the top; existing records keep their data. */
export function saveProject(project: Project): boolean {
  return commit((prev) => {
    const existing = prev.projects.some((item) => item.id === project.id);
    return {
      ...prev,
      projects: existing
        ? prev.projects.map((item) => (item.id === project.id ? { ...item, ...project } : item))
        : [toRecord(project), ...prev.projects],
    };
  });
}

export function updateProject(id: string, patch: Partial<Project>): boolean {
  return commit((prev) => {
    if (!prev.projects.some((project) => project.id === id)) return null;
    return {
      ...prev,
      projects: prev.projects.map((project) => (project.id === id ? { ...project, ...patch } : project)),
    };
  });
}

/**
 * Delete a project record. Its sub-entities move to the orphan bag by default
 * (recoverable, visible in global views only) — `cascade` discards them.
 * Chats are referenced but never destroyed here; the conversation registry
 * keeps them with their original `projectId` (orphan semantics).
 */
export function removeProject(id: string, mode: "keep" | "cascade" = "keep"): boolean {
  return commit((prev) => {
    const target = prev.projects.find((project) => project.id === id);
    if (!target) return null;
    const projects = prev.projects.filter((project) => project.id !== id);
    if (mode === "cascade") return { ...prev, projects };
    return {
      ...prev,
      projects,
      orphans: {
        tasks: [...prev.orphans.tasks, ...target.tasks],
        documents: [...prev.orphans.documents, ...target.documents],
        memories: [...prev.orphans.memories, ...target.memories],
        agents: [...prev.orphans.agents, ...target.agents],
      },
    };
  });
}

/** Flip against the document actually being written, not whatever this tab last read. */
export function togglePin(id: string): boolean {
  return commit((prev) => {
    if (!prev.projects.some((project) => project.id === id)) return null;
    return {
      ...prev,
      projects: prev.projects.map((project) =>
        project.id === id ? { ...project, pinned: !project.pinned } : project,
      ),
    };
  });
}

export function setArchived(id: string, archived: boolean): boolean {
  return updateProject(id, { archived });
}

/**
 * Duplicates the project *definition* only — sub-entities belong to the
 * original and are never cloned, so the copy shares no references at all.
 */
export function duplicateProject(id: string): ProjectRecord | undefined {
  ensureLoaded();
  const source = findRecord(id);
  if (!source) return undefined;
  const copy = toRecord(
    newProjectDraft({
      name: `${source.name} copy`,
      description: source.description,
      icon: source.icon,
      category: source.category,
      visibility: source.visibility,
    }),
  );
  const committed = commit((prev) =>
    prev.projects.some((project) => project.id === id) ? { ...prev, projects: [copy, ...prev.projects] } : null,
  );
  return committed ? copy : undefined;
}

/* ------------------------------------------------------------------ */
/* Entity collections — flattened views + write-first setters           */
/* ------------------------------------------------------------------ */

export function flattenCollection<K extends EntityCollection>(snapshot: RegistryState, col: K): CollectionItem[K][] {
  switch (col) {
    case "tasks":
      return [...snapshot.projects.flatMap((p) => p.tasks), ...snapshot.orphans.tasks] as CollectionItem[K][];
    case "documents":
      return [...snapshot.projects.flatMap((p) => p.documents), ...snapshot.orphans.documents] as CollectionItem[K][];
    case "memories":
      return [...snapshot.projects.flatMap((p) => p.memories), ...snapshot.orphans.memories] as CollectionItem[K][];
    case "agents":
      return [
        ...snapshot.projects.flatMap((p) => p.agents),
        ...snapshot.universalAgents,
        ...snapshot.orphans.agents,
      ] as CollectionItem[K][];
  }
}

/** Rebuild the whole state with `col` replaced by `items`, redistributing by owner. */
function redistribute<K extends EntityCollection>(snapshot: RegistryState, col: K, items: CollectionItem[K][]): RegistryState {
  const next: RegistryState = {
    version: 1,
    projects: snapshot.projects.map((record) => ({ ...record, [col]: [] })),
    universalAgents: col === "agents" ? [] : snapshot.universalAgents,
    orphans: { ...snapshot.orphans, [col]: [] },
  };
  const byId = new Map(next.projects.map((record) => [record.id, record]));
  for (const item of items) {
    const entry = item as CollectionItem[K] & { projectId?: string; scope?: string };
    if (col === "agents" && entry.scope === "universal") {
      (next.universalAgents as Agent[]).push(entry as Agent);
      continue;
    }
    const holder = entry.projectId ? byId.get(entry.projectId) : undefined;
    if (holder) (holder[col] as CollectionItem[K][]).push(entry);
    else (next.orphans[col] as CollectionItem[K][]).push(entry);
  }
  return next;
}

/**
 * The single entity mutation path: resolve `updater` against the flattened
 * collection of the document being written, redistribute items into their
 * owning records, and commit atomically. Returns false (memory untouched) when
 * the write failed. Because the updater runs inside the commit, a cross-tab
 * conflict re-applies it over the newer collection instead of losing items.
 */
export function setCollection<K extends EntityCollection>(col: K, updater: CollectionUpdater<K>): boolean {
  return commit((prev) => {
    const prevItems = flattenCollection(prev, col);
    const nextItems = typeof updater === "function"
      ? (updater as (items: CollectionItem[K][]) => CollectionItem[K][])(prevItems)
      : updater;
    if (nextItems === prevItems) return prev;
    return redistribute(prev, col, nextItems);
  });
}

/**
 * `setCollection` for the collection seams that hand back a plain setter and
 * therefore cannot check the result themselves: a write storage refused becomes
 * the honest failure notice instead of a silent no-op.
 */
export function setCollectionNotifying<K extends EntityCollection>(col: K, updater: CollectionUpdater<K>): boolean {
  if (setCollection(col, updater)) return true;
  if (lastFailure === "storage") notifyStorageFailure();
  return false;
}
