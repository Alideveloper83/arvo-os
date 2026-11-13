import type { Project } from "../types/project.types";

/**
 * Pure document contract for the versioned authoritative project registry
 * (Task 001B). Everything here is browser-free and lossless: parsing validates
 * and preserves unknown fields, the v1→v2 transform copies every record and
 * collection, and unsupported versions are refused rather than coerced into a
 * known shape. Storage I/O and locking live elsewhere; this module only decides
 * whether a document is trustworthy and how a legacy one becomes a v2 document.
 */

export const SCHEMA_VERSION = 2;

export type RegistryOrigin = "fresh" | "migration";

/** A validated v2 document. The index signature keeps future root fields alive. */
export interface RegistryDocument {
  version: 2;
  revision: number;
  origin: RegistryOrigin;
  migratedAt?: string;
  projects: Record<string, unknown>[];
  universalAgents: Record<string, unknown>[];
  orphans: Record<string, unknown>;
  [field: string]: unknown;
}

export interface RegistryPayload {
  version: 2;
  projects: Record<string, unknown>[];
  universalAgents: Record<string, unknown>[];
  orphans: Record<string, unknown>;
  [field: string]: unknown;
}

export type ParseFailure = "corrupt" | "unsupported-schema" | "invalid-data";
export type ParseResult = { ok: true; doc: RegistryDocument } | { ok: false; reason: ParseFailure };
export type LegacyResult = { ok: true; payload: Record<string, unknown> } | { ok: false; reason: ParseFailure };

export function isValidTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

const ENTITY_COLLECTIONS = ["tasks", "documents", "memories", "agents"] as const;
const RESERVED_COLLECTIONS = ["sprints", "milestones", "integrations"] as const;

const isObject = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);

const isIdRecord = (v: unknown): v is Record<string, unknown> =>
  isObject(v) && typeof v.id === "string";

const isIdArray = (v: unknown): v is Record<string, unknown>[] =>
  Array.isArray(v) && v.every(isIdRecord);

const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function validV2Project(p: unknown): boolean {
  if (!isObject(p) || typeof p.id !== "string" || typeof p.name !== "string" || typeof p.description !== "string") {
    return false;
  }
  for (const col of ENTITY_COLLECTIONS) if (!isIdArray(p[col])) return false;
  for (const col of RESERVED_COLLECTIONS) if (!Array.isArray(p[col])) return false;
  return true;
}

function validOrphans(o: unknown): boolean {
  if (!isObject(o)) return false;
  return ENTITY_COLLECTIONS.every((col) => isIdArray(o[col]));
}

/**
 * Validate an authoritative v2 document. Distinguishes a non-document (corrupt),
 * a wrong schema version (unsupported — never coerced) and a structurally broken
 * payload (invalid). A single malformed record invalidates the whole document
 * instead of being silently filtered out, so no accepted data disappears.
 */
export function parseRegistryDocument(raw: unknown): ParseResult {
  if (!isObject(raw)) return { ok: false, reason: "corrupt" };
  if (raw.version !== SCHEMA_VERSION) return { ok: false, reason: "unsupported-schema" };
  if (typeof raw.revision !== "number" || !Number.isInteger(raw.revision) || raw.revision < 0) {
    return { ok: false, reason: "invalid-data" };
  }
  if (raw.origin !== "fresh" && raw.origin !== "migration") return { ok: false, reason: "invalid-data" };
  if (raw.origin === "migration" && !isValidTimestamp(raw.migratedAt)) return { ok: false, reason: "invalid-data" };
  if (!Array.isArray(raw.projects) || !raw.projects.every(validV2Project)) return { ok: false, reason: "invalid-data" };
  if (!isIdArray(raw.universalAgents)) return { ok: false, reason: "invalid-data" };
  if (!validOrphans(raw.orphans)) return { ok: false, reason: "invalid-data" };
  return { ok: true, doc: raw as unknown as RegistryDocument };
}

/**
 * Validate the legacy unified v1 payload. Collections may be absent (older
 * documents predating the reserved arrays); when present they must be sound.
 * Malformed records invalidate the source rather than being dropped.
 */
export function parseLegacyV1(raw: unknown): LegacyResult {
  if (!isObject(raw)) return { ok: false, reason: "corrupt" };
  if (raw.version !== 1) return { ok: false, reason: "unsupported-schema" };
  if (!Array.isArray(raw.projects)) return { ok: false, reason: "invalid-data" };
  for (const p of raw.projects) {
    if (!isObject(p) || typeof p.id !== "string" || typeof p.name !== "string" || typeof p.description !== "string") {
      return { ok: false, reason: "invalid-data" };
    }
    for (const col of [...ENTITY_COLLECTIONS, ...RESERVED_COLLECTIONS]) {
      if (p[col] === undefined) continue;
      if (!Array.isArray(p[col])) return { ok: false, reason: "invalid-data" };
      if ((ENTITY_COLLECTIONS as readonly string[]).includes(col) && !isIdArray(p[col])) {
        return { ok: false, reason: "invalid-data" };
      }
    }
  }
  if (raw.universalAgents !== undefined && !isIdArray(raw.universalAgents)) return { ok: false, reason: "invalid-data" };
  if (raw.orphans !== undefined) {
    if (!isObject(raw.orphans)) return { ok: false, reason: "invalid-data" };
    for (const col of ENTITY_COLLECTIONS) {
      if (raw.orphans[col] !== undefined && !isIdArray(raw.orphans[col])) return { ok: false, reason: "invalid-data" };
    }
  }
  return { ok: true, payload: raw };
}

/**
 * The single defined v1→v2 step: copy the payload verbatim, fill any absent
 * collection with an empty array so the v2 contract holds, bump the version and
 * stamp revision 0 / migration provenance. No record, field or relationship is
 * altered or removed.
 */
export function migrateV1Document(payload: Record<string, unknown>, now?: string): RegistryDocument {
  const projects = asArray(payload.projects).map((p) => {
    const rec = isObject(p) ? p : {};
    return {
      ...rec,
      tasks: asArray(rec.tasks),
      documents: asArray(rec.documents),
      memories: asArray(rec.memories),
      agents: asArray(rec.agents),
      sprints: asArray(rec.sprints),
      milestones: asArray(rec.milestones),
      integrations: asArray(rec.integrations),
    };
  });
  const o = isObject(payload.orphans) ? payload.orphans : {};
  return {
    ...payload,
    version: SCHEMA_VERSION,
    revision: 0,
    origin: "migration",
    migratedAt: now ?? new Date().toISOString(),
    projects,
    universalAgents: asArray(payload.universalAgents) as Record<string, unknown>[],
    orphans: {
      ...o,
      tasks: asArray(o.tasks),
      documents: asArray(o.documents),
      memories: asArray(o.memories),
      agents: asArray(o.agents),
    },
  };
}

/** Group validated loose entities into a v2 payload by `projectId` / `scope`. */
export function assembleRegistry(
  metas: Project[],
  entities: { tasks: unknown[]; documents: unknown[]; memories: unknown[]; agents: unknown[] },
): RegistryPayload {
  const projects = metas.map((m) => ({
    ...m,
    tasks: [] as unknown[], documents: [] as unknown[], memories: [] as unknown[], agents: [] as unknown[],
    sprints: [] as unknown[], milestones: [] as unknown[], integrations: [] as unknown[],
  }));
  const byId = new Map(projects.map((p) => [p.id, p]));
  const orphans: Record<string, unknown[]> = { tasks: [], documents: [], memories: [], agents: [] };
  const universalAgents: Record<string, unknown>[] = [];
  const place = (col: "tasks" | "documents" | "memories", list: unknown[]) => {
    for (const entry of list) {
      const projectId = isObject(entry) ? entry.projectId : undefined;
      const holder = typeof projectId === "string" ? byId.get(projectId) : undefined;
      (holder ? holder[col] : orphans[col]).push(entry);
    }
  };
  place("tasks", entities.tasks);
  place("documents", entities.documents);
  place("memories", entities.memories);
  for (const agent of entities.agents) {
    if (isObject(agent) && agent.scope === "universal") { universalAgents.push(agent); continue; }
    const projectId = isObject(agent) ? agent.projectId : undefined;
    const holder = typeof projectId === "string" ? byId.get(projectId) : undefined;
    (holder ? holder.agents : orphans.agents).push(agent as Record<string, unknown>);
  }
  return { version: SCHEMA_VERSION, projects, universalAgents, orphans };
}

interface Pruneable {
  projects: { id: string }[];
  orphans: { tasks: { projectId?: string }[]; documents: { projectId?: string }[]; memories: { projectId?: string }[]; agents: { projectId?: string }[] };
}

/**
 * Retire the known demo seeds (p2/p3/p4) exactly as the registry always has.
 * This is a pre-existing product decision, not a migration loss: user projects
 * carry generated uuids and can never match. Idempotent — returns the same
 * reference once no retired id remains.
 */
export function pruneRetiredDemo<T extends Pruneable>(state: T, retiredIds: readonly string[]): T {
  const ids = new Set<string>(retiredIds);
  if (!state.projects.some((p) => ids.has(p.id))) return state;
  const loose = <E extends { projectId?: string }>(items: E[]) => items.filter((i) => !ids.has(i.projectId ?? ""));
  return {
    ...state,
    projects: state.projects.filter((p) => !ids.has(p.id)),
    orphans: {
      ...state.orphans,
      tasks: loose(state.orphans.tasks),
      documents: loose(state.orphans.documents),
      memories: loose(state.orphans.memories),
      agents: loose(state.orphans.agents),
    },
  };
}

export function serializeDocument(doc: RegistryDocument): string {
  return JSON.stringify(doc);
}
