import {
  isBrowser,
  readParsedStrict,
  readRawStrict,
  writeRawStrict,
  readBackEquals,
  locksAvailable,
  withExclusiveLock,
  storageKeys,
} from "@/infrastructure/persistence";
import { notifyStorageConflict } from "@/shared/state/storage-conflict";
import { notifyStorageFailure } from "@/shared/state/storage-failure";
import type { Agent } from "@/domains/agents/types/agent.types";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
import { normalizeMemory } from "@/domains/memory/state/memory-store";
import type { MemoryItem } from "@/domains/memory/types/memory.types";
import type { Task } from "@/domains/tasks/types/task.types";
import { initialProjects, RETIRED_DEMO_SEEDS } from "../data/projects.mock";
import type { Project } from "../types/project.types";
import {
  SCHEMA_VERSION,
  parseRegistryDocument,
  parseLegacyV1,
  migrateV1Document,
  assembleRegistry,
  pruneRetiredDemo,
  serializeDocument,
  isValidTimestamp,
  type RegistryDocument,
  type RegistryOrigin,
  type ParseFailure,
} from "./registry-schema";

/**
 * The single authoritative Project Registry (Task 001B cutover).
 *
 * One versioned document (`arvo:project-registry:v2`) holds every project record
 * with its sub-entity collections embedded, the project-independent agent pool
 * and an orphan bag. The legacy `arvo:project-registry` key is a migration source
 * and preserved recovery snapshot only: after cutover it is never written, never
 * read as a fallback and never re-imported.
 *
 * Safety model:
 * - Every cooperating writer serializes through one exclusive Web Lock, reading
 *   and validating fresh state inside the lock before persisting and verifying
 *   the result. Environments without Web Locks fail closed.
 * - Migration is gated behind an explicit legacy-tab reconciliation confirmation
 *   and is failure-safe: the legacy source is preserved, a valid destination is
 *   never overwritten, and success is marked only after read-back verification.
 * - Subscribers see a new snapshot only after persistence succeeds.
 */

export interface ProjectRecord extends Project {
  tasks: Task[];
  documents: KnowledgeItem[];
  memories: MemoryItem[];
  agents: Agent[];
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
  version: 2;
  projects: ProjectRecord[];
  universalAgents: Agent[];
  orphans: OrphanBag;
  [field: string]: unknown;
}

/** Functional updater only: a replacement array could carry a stale snapshot. */
export type CollectionUpdater<K extends EntityCollection> =
  (prev: CollectionItem[K][]) => CollectionItem[K][];

export type WriteFailure =
  | "storage"
  | "conflict"
  | "unsupported"
  | "invalid-data"
  | "unsupported-schema"
  | "not-ready"
  | "not-found";

export type WriteResult<T = void> =
  | { ok: true; value: T }
  | { ok: false; reason: WriteFailure };

const ok = (): WriteResult => ({ ok: true, value: undefined });
const okValue = <T>(value: T): WriteResult<T> => ({ ok: true, value });
const fail = (reason: WriteFailure): WriteResult => ({ ok: false, reason });

export function writeFailureMessage(reason: WriteFailure): string {
  switch (reason) {
    case "storage": return "Couldn't save — browser storage is full or blocked.";
    case "conflict": return "Couldn't save — another tab changed this data. Reload and try again.";
    case "unsupported": return "This browser can't coordinate safe saves. Use a supported browser over HTTPS.";
    case "unsupported-schema": return "This data uses a newer storage format. Update ArVO to continue.";
    case "invalid-data": return "Couldn't save — the data failed validation.";
    case "not-ready": return "Storage is still being prepared. Wait for the upgrade to finish.";
    case "not-found": return "That item no longer exists. Reload and try again.";
  }
}

export type RecoveryReason =
  | "corrupt-destination"
  | "unsupported-destination"
  | "invalid-destination"
  | "corrupt-legacy"
  | "unsupported-legacy"
  | "invalid-legacy"
  | "removed-after-cutover"
  | "marker-corrupt";

export type RegistryStatus =
  | { phase: "checking" }
  | { phase: "ready" }
  | { phase: "reconciliation-required"; source: "unified" | "flat" }
  | { phase: "migrating" }
  | { phase: "migrated" }
  | { phase: "failed"; reason: WriteFailure }
  | { phase: "recovery-required"; reason: RecoveryReason }
  | { phase: "blocked" }
  | { phase: "unsupported" };

const AUTH_KEY = storageKeys.projects.authoritative;
const LEGACY_KEY = storageKeys.projects.unified;
const MARKER_KEY = storageKeys.projects.cutover;
const LOCK_NAME = AUTH_KEY;
const CHANNEL_NAME = AUTH_KEY;

type CutoverMarker = { version: 1; at: string };
type MarkerReadResult =
  | { status: "missing" }
  | { status: "ok"; marker: CutoverMarker; raw: string }
  | { status: "blocked" }
  | { status: "corrupt" };

type Listener = (local: boolean) => void;
const listeners = new Set<Listener>();
const statusListeners = new Set<() => void>();

const isArray = (v: unknown): v is unknown[] => Array.isArray(v);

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

function toRecord(meta: Project): ProjectRecord {
  return {
    ...meta,
    tasks: [], documents: [], memories: [], agents: [],
    sprints: [], milestones: [], integrations: [],
  };
}

const emptyEntities = () => ({
  tasks: [],
  documents: [],
  memories: [],
  agents: [],
});

function buildServerState(): RegistryState {
  return assembleRegistry([], emptyEntities()) as unknown as RegistryState;
}

const serverState: RegistryState = buildServerState();

let state: RegistryState = serverState;
let revision = 0;
let status: RegistryStatus = { phase: "checking" };

function emit(local: boolean): void {
  listeners.forEach((listener) => listener(local));
}

function setStatus(next: RegistryStatus): void {
  status = next;
  statusListeners.forEach((listener) => listener());
}

export function subscribeRegistry(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function subscribeRegistryStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => { statusListeners.delete(listener); };
}

export function getRegistryStatus(): RegistryStatus {
  return status;
}

const SERVER_STATUS: RegistryStatus = { phase: "checking" };
export function getServerRegistryStatus(): RegistryStatus {
  return SERVER_STATUS;
}

export function getRegistry(): RegistryState {
  return state;
}

export function getServerRegistry(): RegistryState {
  return serverState;
}

/** Reset only the live runtime snapshot; persisted registry bytes stay untouched. */
export function resetRuntimeState(): void {
  state = serverState;
  revision = 0;
  emit(false);
}

export function findRecord(id: string): ProjectRecord | undefined {
  return state.projects.find((project) => project.id === id);
}

export function getProjects(): ProjectRecord[] {
  return state.projects;
}

export function getServerProjects(): ProjectRecord[] {
  return serverState.projects;
}

export function findProject(id: string): ProjectRecord | undefined {
  return findRecord(id);
}

export function retiredDemoSeeds(): typeof RETIRED_DEMO_SEEDS {
  return RETIRED_DEMO_SEEDS;
}

/* ------------------------------------------------------------------ */
/* Document adoption + status                                          */
/* ------------------------------------------------------------------ */

function adoptDoc(doc: RegistryDocument): void {
  const { revision: rev, ...payload } = doc;
  state = payload as unknown as RegistryState;
  revision = rev;
}

function recoveryForParse(reason: ParseFailure): RecoveryReason {
  if (reason === "corrupt") return "corrupt-destination";
  if (reason === "unsupported-schema") return "unsupported-destination";
  return "invalid-destination";
}

function failureForParse(reason: ParseFailure): WriteFailure {
  return reason === "unsupported-schema" ? "unsupported-schema" : "invalid-data";
}

function legacyRecoveryForParse(reason: ParseFailure): RecoveryReason {
  if (reason === "corrupt") return "corrupt-legacy";
  if (reason === "unsupported-schema") return "unsupported-legacy";
  return "invalid-legacy";
}

/** Persist the retired-demo prune through the coordinated path (idempotent). */
function schedulePrune(): void {
  void commit((prev) => pruneRetiredDemo(prev, RETIRED_DEMO_SEEDS.projectIds));
}

function readCutoverMarker(): MarkerReadResult {
  const result = readParsedStrict<unknown>(MARKER_KEY);
  if (result.status === "missing") return result;
  if (result.status === "blocked") return result;
  if (result.status === "corrupt") return result;
  const value = result.value;
  if (!value || typeof value !== "object" || Array.isArray(value)) return { status: "corrupt" };
  const marker = value as Partial<CutoverMarker>;
  if (marker.version !== 1 || !isValidTimestamp(marker.at)) return { status: "corrupt" };
  return { status: "ok", marker: marker as CutoverMarker, raw: JSON.stringify(value) };
}

function writeMarkerIfNeeded(): WriteResult {
  const marker = readCutoverMarker();
  if (marker.status === "ok") return ok();
  if (marker.status === "blocked") return fail("storage");
  if (marker.status === "corrupt") return fail("invalid-data");
  const value = JSON.stringify({ version: 1, at: new Date().toISOString() });
  if (!writeRawStrict(MARKER_KEY, value) || !readBackEquals(MARKER_KEY, value)) return fail("storage");
  const persisted = readCutoverMarker();
  return persisted.status === "ok" && persisted.raw === value ? ok() : fail("storage");
}

let channel: BroadcastChannel | null = null;
function broadcastCutover(): void {
  channel?.postMessage({ type: "cutover" });
}

/**
 * Decide the registry phase from storage. Reads are strict so absence, corruption
 * and a blocked store stay distinct; nothing seeds over unresolved data and a
 * valid destination is adopted without ever consulting the legacy source.
 */
function initialize(): void {
  if (!isBrowser()) return;
  if (!locksAvailable()) { setStatus({ phase: "unsupported" }); return; }

  const dest = readParsedStrict<unknown>(AUTH_KEY);
  if (dest.status === "blocked") { setStatus({ phase: "blocked" }); return; }
  if (dest.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "corrupt-destination" }); return; }
  if (dest.status === "ok") {
    const parsed = parseRegistryDocument(dest.value);
    if (!parsed.ok) { setStatus({ phase: "recovery-required", reason: recoveryForParse(parsed.reason) }); return; }
    const marker = readCutoverMarker();
    if (marker.status === "blocked") { setStatus({ phase: "blocked" }); return; }
    if (marker.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "marker-corrupt" }); return; }
    if (marker.status === "missing" && parsed.doc.origin === "migration") {
      const markerWrite = writeMarkerIfNeeded();
      if (!markerWrite.ok) {
        setStatus(markerWrite.reason === "storage" ? { phase: "failed", reason: "storage" } : { phase: "recovery-required", reason: "marker-corrupt" });
        return;
      }
    }
    adoptDoc(parsed.doc);
    setStatus({ phase: "ready" });
    emit(false);
    schedulePrune();
    return;
  }

  // Destination missing — a completed cutover marker forbids re-import.
  const marker = readCutoverMarker();
  if (marker.status === "blocked") { setStatus({ phase: "blocked" }); return; }
  if (marker.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "marker-corrupt" }); return; }
  if (marker.status === "ok") { setStatus({ phase: "recovery-required", reason: "removed-after-cutover" }); return; }

  const legacy = readParsedStrict<unknown>(LEGACY_KEY);
  if (legacy.status === "blocked") { setStatus({ phase: "blocked" }); return; }
  if (legacy.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "corrupt-legacy" }); return; }
  if (legacy.status === "ok") {
    const parsed = parseLegacyV1(legacy.value);
    if (!parsed.ok) { setStatus({ phase: "recovery-required", reason: legacyRecoveryForParse(parsed.reason) }); return; }
    setStatus({ phase: "reconciliation-required", source: "unified" });
    return;
  }

  const flat = inspectFlatLegacy();
  if (flat === "blocked") { setStatus({ phase: "blocked" }); return; }
  if (flat === "corrupt") { setStatus({ phase: "recovery-required", reason: "corrupt-legacy" }); return; }
  if (flat === "present") { setStatus({ phase: "reconciliation-required", source: "flat" }); return; }

  void seedFresh();
}

/** Strict presence/soundness check of the pre-unified flat legacy keys. */
function inspectFlatLegacy(): "absent" | "present" | "corrupt" | "blocked" {
  const keys = [
    storageKeys.projects.registry, storageKeys.projects.created,
    storageKeys.tasks.board, storageKeys.knowledge.items,
    storageKeys.memory.items, storageKeys.agents.roster,
  ];
  let present = false;
  for (const key of keys) {
    const result = readParsedStrict<unknown>(key);
    if (result.status === "blocked") return "blocked";
    if (result.status === "corrupt") return "corrupt";
    if (result.status === "ok") present = true;
  }
  return present ? "present" : "absent";
}

async function seedFresh(): Promise<void> {
  try {
    await withExclusiveLock(LOCK_NAME, async () => {
      const dest = readParsedStrict<unknown>(AUTH_KEY);
      if (dest.status === "ok") {
        const parsed = parseRegistryDocument(dest.value);
        if (!parsed.ok) { setStatus({ phase: "recovery-required", reason: recoveryForParse(parsed.reason) }); return; }
        const marker = readCutoverMarker();
        if (marker.status === "blocked") { setStatus({ phase: "blocked" }); return; }
        if (marker.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "marker-corrupt" }); return; }
        if (marker.status === "missing" && parsed.doc.origin === "migration") {
          const markerWrite = writeMarkerIfNeeded();
          if (!markerWrite.ok) {
            setStatus(markerWrite.reason === "storage" ? { phase: "failed", reason: "storage" } : { phase: "recovery-required", reason: "marker-corrupt" });
            return;
          }
        }
        adoptDoc(parsed.doc); setStatus({ phase: "ready" }); emit(false); schedulePrune();
        return;
      }
      if (dest.status === "blocked") { setStatus({ phase: "blocked" }); return; }
      if (dest.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "corrupt-destination" }); return; }
      const marker = readCutoverMarker();
      if (marker.status === "blocked") { setStatus({ phase: "blocked" }); return; }
      if (marker.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "marker-corrupt" }); return; }
      if (marker.status === "ok") { setStatus({ phase: "recovery-required", reason: "removed-after-cutover" }); return; }
      if (readRawStrict(LEGACY_KEY).status === "ok") { setStatus({ phase: "reconciliation-required", source: "unified" }); return; }
      const flat = inspectFlatLegacy();
      if (flat === "present" || flat === "corrupt" || flat === "blocked") {
        setStatus(flat === "present" ? { phase: "reconciliation-required", source: "flat" } : flat === "corrupt" ? { phase: "recovery-required", reason: "corrupt-legacy" } : { phase: "blocked" });
        return;
      }
      const payload = assembleRegistry([], emptyEntities());
      const doc = { ...payload, revision: 0, origin: "fresh" as RegistryOrigin } as RegistryDocument;
      const serialized = serializeDocument(doc);
      if (!writeRawStrict(AUTH_KEY, serialized) || !readBackEquals(AUTH_KEY, serialized)) {
        setStatus({ phase: "failed", reason: "storage" });
        return;
      }
      adoptDoc(doc);
      setStatus({ phase: "ready" });
      emit(false);
      schedulePrune();
    });
  } catch {
    setStatus({ phase: "failed", reason: "storage" });
  }
}

/** Build a v2 document from the legacy source, losslessly and strictly. */
function buildMigrationDocument():
  | { ok: true; doc: RegistryDocument }
  | { ok: false; status: RegistryStatus; reason: WriteFailure } {
  const legacy = readParsedStrict<unknown>(LEGACY_KEY);
  if (legacy.status === "blocked") return { ok: false, status: { phase: "blocked" }, reason: "storage" };
  if (legacy.status === "corrupt") return { ok: false, status: { phase: "recovery-required", reason: "corrupt-legacy" }, reason: "invalid-data" };
  if (legacy.status === "ok") {
    const parsed = parseLegacyV1(legacy.value);
    if (!parsed.ok) return { ok: false, status: { phase: "recovery-required", reason: legacyRecoveryForParse(parsed.reason) }, reason: failureForParse(parsed.reason) };
    const doc = migrateV1Document(parsed.payload);
    return { ok: true, doc: pruneMigration(doc) };
  }

  // Pre-unified flat keys.
  const flatKeys = [
    storageKeys.projects.registry, storageKeys.projects.created,
    storageKeys.tasks.board, storageKeys.knowledge.items,
    storageKeys.memory.items, storageKeys.agents.roster,
  ];
  for (const key of flatKeys) {
    const result = readParsedStrict<unknown>(key);
    if (result.status === "blocked") return { ok: false, status: { phase: "blocked" }, reason: "storage" };
    if (result.status === "corrupt") return { ok: false, status: { phase: "recovery-required", reason: "corrupt-legacy" }, reason: "invalid-data" };
  }
  const readList = (key: string): unknown[] => {
    const result = readParsedStrict<unknown>(key);
    return result.status === "ok" && isArray(result.value) ? result.value : [];
  };
  const v1metas = readList(storageKeys.projects.registry);
  const created = readList(storageKeys.projects.created) as Project[];
  const metas: Project[] = v1metas.length
    ? (v1metas.filter((m) => m && typeof (m as Project).id === "string") as Project[])
    : [...created, ...initialProjects.filter((seed) => !created.some((c) => c.id === seed.id))];
  const entities = {
    tasks: readList(storageKeys.tasks.board),
    documents: readList(storageKeys.knowledge.items),
    memories: normalizeMemory(readList(storageKeys.memory.items)),
    agents: normalizeAgents(readList(storageKeys.agents.roster)),
  };
  const payload = assembleRegistry(metas, entities);
  const doc = { ...payload, revision: 0, origin: "migration" as RegistryOrigin, migratedAt: new Date().toISOString() } as RegistryDocument;
  return { ok: true, doc: pruneMigration(doc) };
}

function pruneMigration(doc: RegistryDocument): RegistryDocument {
  return pruneRetiredDemo(doc as unknown as RegistryState, RETIRED_DEMO_SEEDS.projectIds) as unknown as RegistryDocument;
}

/**
 * User-confirmed, failure-safe cutover. Runs entirely inside the exclusive lock:
 * re-check the destination, validate the legacy source, transform losslessly,
 * validate the complete result, persist, read back, then mark success. The legacy
 * source is never modified or deleted.
 */
export async function confirmMigration(): Promise<WriteResult> {
  if (!locksAvailable()) { setStatus({ phase: "unsupported" }); return fail("unsupported"); }
  setStatus({ phase: "migrating" });
  try {
    return await withExclusiveLock(LOCK_NAME, async () => {
      const dest = readParsedStrict<unknown>(AUTH_KEY);
      if (dest.status === "blocked") { setStatus({ phase: "blocked" }); return fail("storage"); }
      if (dest.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "corrupt-destination" }); return fail("invalid-data"); }
      if (dest.status === "ok") {
        const parsed = parseRegistryDocument(dest.value);
        if (!parsed.ok) { setStatus({ phase: "recovery-required", reason: recoveryForParse(parsed.reason) }); return fail(failureForParse(parsed.reason)); }
        const marker = readCutoverMarker();
        if (marker.status === "blocked") { setStatus({ phase: "blocked" }); return fail("storage"); }
        if (marker.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "marker-corrupt" }); return fail("invalid-data"); }
        adoptDoc(parsed.doc);
        const markerWrite = writeMarkerIfNeeded();
        if (!markerWrite.ok) {
          setStatus(markerWrite.reason === "storage" ? { phase: "failed", reason: "storage" } : { phase: "recovery-required", reason: "marker-corrupt" });
          return markerWrite;
        }
        setStatus({ phase: "migrated" });
        emit(false);
        broadcastCutover();
        return ok();
      }

      const marker = readCutoverMarker();
      if (marker.status === "blocked") { setStatus({ phase: "blocked" }); return fail("storage"); }
      if (marker.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "marker-corrupt" }); return fail("invalid-data"); }
      if (marker.status === "ok") { setStatus({ phase: "recovery-required", reason: "removed-after-cutover" }); return fail("conflict"); }

      const built = buildMigrationDocument();
      if (!built.ok) { setStatus(built.status); return fail(built.reason); }

      const serialized = serializeDocument(built.doc);
      const roundTrip = parseRegistryDocument(JSON.parse(serialized));
      if (!roundTrip.ok) { setStatus({ phase: "recovery-required", reason: "invalid-destination" }); return fail("invalid-data"); }

      if (!writeRawStrict(AUTH_KEY, serialized) || !readBackEquals(AUTH_KEY, serialized)) {
        setStatus({ phase: "failed", reason: "storage" });
        return fail("storage");
      }
      const markerWrite = writeMarkerIfNeeded();
      if (!markerWrite.ok) {
        setStatus(markerWrite.reason === "storage" ? { phase: "failed", reason: "storage" } : { phase: "recovery-required", reason: "marker-corrupt" });
        return markerWrite;
      }
      adoptDoc(built.doc);
      setStatus({ phase: "migrated" });
      emit(false);
      broadcastCutover();
      return ok();
    });
  } catch {
    setStatus({ phase: "failed", reason: "storage" });
    return fail("storage");
  }
}

/** Leave the post-migration success screen and enter the application. */
export function acknowledgeMigration(): void {
  if (status.phase === "migrated") setStatus({ phase: "ready" });
}

/** Re-read storage after a failure/recovery screen; never overwrites data. */
export function retryInitialization(): void {
  initialize();
}

/* ------------------------------------------------------------------ */
/* Coordinated writes                                                  */
/* ------------------------------------------------------------------ */

type RegistryTransform = (prev: RegistryState) => RegistryState | null;

async function commit(transform: RegistryTransform): Promise<WriteResult> {
  if (!locksAvailable()) { setStatus({ phase: "unsupported" }); return fail("unsupported"); }
  if (status.phase !== "ready") return fail("not-ready");
  try {
    return await withExclusiveLock(LOCK_NAME, async () => {
      const read = readParsedStrict<unknown>(AUTH_KEY);
      if (read.status === "missing") { setStatus({ phase: "recovery-required", reason: "removed-after-cutover" }); return fail("not-ready"); }
      if (read.status === "blocked") { setStatus({ phase: "blocked" }); return fail("storage"); }
      if (read.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "corrupt-destination" }); return fail("invalid-data"); }
      const parsed = parseRegistryDocument(read.value);
      if (!parsed.ok) { setStatus({ phase: "recovery-required", reason: recoveryForParse(parsed.reason) }); return fail(failureForParse(parsed.reason)); }

      const fresh = parsed.doc as unknown as RegistryState;
      const next = transform(fresh);
      if (next == null) return fail("not-found");
      if (next === fresh) { adoptDoc(parsed.doc); return ok(); }

      const candidate = { ...parsed.doc, ...(next as Record<string, unknown>), version: SCHEMA_VERSION, revision: parsed.doc.revision + 1 } as RegistryDocument;
      const check = parseRegistryDocument(candidate);
      if (!check.ok) return fail(failureForParse(check.reason));
      const serialized = serializeDocument(check.doc);
      if (!writeRawStrict(AUTH_KEY, serialized)) return fail("storage");
      if (!readBackEquals(AUTH_KEY, serialized)) return fail("conflict");

      state = next;
      revision = check.doc.revision;
      emit(true);
      return ok();
    });
  } catch {
    return fail("storage");
  }
}

/* ------------------------------------------------------------------ */
/* Project meta                                                        */
/* ------------------------------------------------------------------ */

export type ProjectDraftOverrides = Partial<
  Pick<Project, "name" | "description" | "icon" | "category" | "visibility" | "aiActive" | "lastAiActivity">
>;

export function newProjectDraft(overrides: ProjectDraftOverrides = {}): Project {
  return {
    id: crypto.randomUUID(),
    origin: "user",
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

export function saveProject(project: Project): Promise<WriteResult> {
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

export function updateProject(id: string, patch: Partial<Project>): Promise<WriteResult> {
  return commit((prev) => {
    if (!prev.projects.some((project) => project.id === id)) return null;
    return {
      ...prev,
      projects: prev.projects.map((project) => (project.id === id ? { ...project, ...patch } : project)),
    };
  });
}

export function removeProject(id: string, mode: "keep" | "cascade" = "keep"): Promise<WriteResult> {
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

export function togglePin(id: string): Promise<WriteResult> {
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

export function setArchived(id: string, archived: boolean): Promise<WriteResult> {
  return updateProject(id, { archived });
}

export async function duplicateProject(id: string): Promise<WriteResult<ProjectRecord>> {
  let copy: ProjectRecord | undefined;
  const result = await commit((prev) => {
    const source = prev.projects.find((project) => project.id === id);
    if (!source) return null;
    copy = toRecord(newProjectDraft({
      name: `${source.name} copy`,
      description: source.description,
      icon: source.icon,
      category: source.category,
      visibility: source.visibility,
    }));
    return { ...prev, projects: [copy, ...prev.projects] };
  });
  return result.ok ? okValue(copy as ProjectRecord) : result;
}

/* ------------------------------------------------------------------ */
/* Entity collections                                                  */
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

function redistribute<K extends EntityCollection>(snapshot: RegistryState, col: K, items: CollectionItem[K][]): RegistryState {
  const next: RegistryState = {
    ...snapshot,
    version: SCHEMA_VERSION,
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

export function setCollection<K extends EntityCollection>(col: K, updater: CollectionUpdater<K>): Promise<WriteResult> {
  return commit((prev) => {
    const prevItems = flattenCollection(prev, col);
    const nextItems = updater(prevItems);
    return redistribute(prev, col, nextItems);
  });
}

export async function setCollectionNotifying<K extends EntityCollection>(col: K, updater: CollectionUpdater<K>): Promise<WriteResult> {
  const result = await setCollection(col, updater);
  if (!result.ok) {
    if (result.reason === "conflict") notifyStorageConflict();
    else notifyStorageFailure();
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* Cross-tab adoption + boot                                           */
/* ------------------------------------------------------------------ */

function adoptExternal(): void {
  const read = readParsedStrict<unknown>(AUTH_KEY);
  if (read.status === "missing") { setStatus({ phase: "recovery-required", reason: "removed-after-cutover" }); return; }
  if (read.status === "blocked") { setStatus({ phase: "blocked" }); return; }
  if (read.status === "corrupt") { setStatus({ phase: "recovery-required", reason: "corrupt-destination" }); return; }
  const parsed = parseRegistryDocument(read.value);
  if (!parsed.ok) { setStatus({ phase: "recovery-required", reason: recoveryForParse(parsed.reason) }); return; }
  if (parsed.doc.revision === revision && status.phase === "ready") return;
  adoptDoc(parsed.doc);
  if (status.phase !== "ready") setStatus({ phase: "ready" });
  emit(false);
}

if (isBrowser()) {
  window.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== AUTH_KEY && event.key !== MARKER_KEY) return;
    if (status.phase === "ready") adoptExternal();
    else initialize();
  });
  if (typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => {
      if (event.data?.type === "cutover" && status.phase !== "ready") initialize();
    };
  }
  initialize();
}
