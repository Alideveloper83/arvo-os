import type { RecordOrigin } from "../types/record-contract";

export const RECORD_CLASSIFICATIONS = ["user-owned", "system", "fixture", "ambiguous"] as const;
export type RecordClassification = (typeof RECORD_CLASSIFICATIONS)[number];

export type ClassificationDomain =
  | "projects"
  | "tasks"
  | "knowledge"
  | "documents"
  | "memory"
  | "conversations"
  | "messages"
  | "agents"
  | "notifications"
  | "other";

export type ClassificationReasonCode =
  | "explicit-user-provenance"
  | "explicit-system-provenance"
  | "explicit-fixture-provenance"
  | "migration-provenance-review"
  | "missing-provenance"
  | "invalid-provenance"
  | "conflicting-provenance"
  | "retired-fixture-identity"
  | "retired-fixture-review"
  | "duplicate-identifier"
  | "missing-identifier"
  | "missing-project-reference"
  | "orphaned-project-reference"
  | "invalid-project-scope"
  | "missing-conversation-reference"
  | "orphaned-conversation-reference"
  | "missing-source-reference"
  | "orphaned-source-reference";

export interface ClassificationSource {
  name: string;
  domain: ClassificationDomain;
  records: readonly unknown[];
}

export interface ClassificationSnapshot {
  sources: readonly ClassificationSource[];
  /** Exact retired IDs only; content similarity is never used. */
  retiredFixtureIds?: readonly string[];
  /** Exact project IDs whose related records are legacy fixture candidates. */
  retiredFixtureProjectIds?: readonly string[];
}

export interface ClassifiedRecord {
  domain: ClassificationDomain;
  source: string;
  id: string;
  classification: RecordClassification;
  reasonCode: ClassificationReasonCode;
  reason: string;
  record: unknown;
}

export interface ClassificationIssue {
  domain: ClassificationDomain;
  source: string;
  id?: string;
  code: ClassificationReasonCode;
  detail: string;
}

export interface ClassificationReport {
  records: ClassifiedRecord[];
  issues: ClassificationIssue[];
  counts: Record<RecordClassification, number>;
}

const origins = new Set<RecordOrigin>(["user", "system", "migration", "fixture"]);

function objectRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function recordId(value: unknown): string {
  const record = objectRecord(value);
  return typeof record?.id === "string" ? record.id : "";
}

function declaredOrigins(value: unknown): { origin?: RecordOrigin; conflict: boolean; invalid: boolean } {
  const record = objectRecord(value);
  if (!record) return { conflict: false, invalid: true };
  const values = [record.origin, objectRecord(record.provenance)?.origin]
    .filter((origin): origin is string => origin !== undefined);
  if (values.some((origin) => !origins.has(origin as RecordOrigin))) {
    return { conflict: false, invalid: true };
  }
  const unique = [...new Set(values)] as RecordOrigin[];
  return { origin: unique[0], conflict: unique.length > 1, invalid: false };
}

function reasonText(code: ClassificationReasonCode): string {
  switch (code) {
    case "explicit-user-provenance": return "Record explicitly declares user provenance.";
    case "explicit-system-provenance": return "Record explicitly declares system provenance.";
    case "explicit-fixture-provenance": return "Record explicitly declares fixture provenance.";
    case "migration-provenance-review": return "Migration provenance is preserved but does not prove user ownership.";
    case "missing-provenance": return "No trustworthy provenance was present.";
    case "invalid-provenance": return "The provenance value is unsupported or malformed.";
    case "conflicting-provenance": return "Multiple provenance declarations disagree.";
    case "retired-fixture-identity": return "The record matches an exact documented retired fixture identity.";
    case "retired-fixture-review": return "A migrated record matches a retired identity and requires review.";
    case "duplicate-identifier": return "The same domain and identifier appeared more than once.";
    case "missing-identifier": return "The record has no stable identifier.";
    case "missing-project-reference": return "This domain requires a project reference.";
    case "orphaned-project-reference": return "The project reference does not resolve in the inspected sources.";
    case "invalid-project-scope": return "The agent project scope and project reference disagree.";
    case "missing-conversation-reference": return "The message has no conversation reference.";
    case "orphaned-conversation-reference": return "The message references a conversation not present in the inspected sources.";
    case "missing-source-reference": return "The notification source reference is incomplete.";
    case "orphaned-source-reference": return "The notification source reference does not resolve.";
  }
}

function exactRetired(record: Record<string, unknown>, domain: ClassificationDomain, snapshot: ClassificationSnapshot): boolean {
  const ids = new Set(snapshot.retiredFixtureIds ?? []);
  const projects = new Set(snapshot.retiredFixtureProjectIds ?? []);
  return ids.has(record.id as string) ||
    (domain === "projects" && typeof record.name === "string" && projects.has(record.id as string)) ||
    (typeof record.projectId === "string" && projects.has(record.projectId));
}

function classifyOne(source: ClassificationSource, value: unknown, snapshot: ClassificationSnapshot): ClassifiedRecord {
  const record = objectRecord(value);
  const id = recordId(value);
  const declared = declaredOrigins(value);
  let classification: RecordClassification = "ambiguous";
  let reasonCode: ClassificationReasonCode = "missing-provenance";

  if (!id) {
    reasonCode = "missing-identifier";
  } else if (declared.conflict) {
    reasonCode = "conflicting-provenance";
  } else if (declared.invalid) {
    reasonCode = "invalid-provenance";
  } else if (declared.origin === "user") {
    classification = "user-owned";
    reasonCode = "explicit-user-provenance";
  } else if (declared.origin === "system") {
    classification = "system";
    reasonCode = "explicit-system-provenance";
  } else if (declared.origin === "fixture") {
    classification = "fixture";
    reasonCode = "explicit-fixture-provenance";
  } else if (declared.origin === "migration") {
    reasonCode = exactRetired(record ?? {}, source.domain, snapshot) ? "retired-fixture-review" : "migration-provenance-review";
  } else if (exactRetired(record ?? {}, source.domain, snapshot)) {
    classification = "fixture";
    reasonCode = "retired-fixture-identity";
  }

  return { domain: source.domain, source: source.name, id, classification, reasonCode, reason: reasonText(reasonCode), record: value };
}

function sortRecords(records: ClassifiedRecord[]): ClassifiedRecord[] {
  return [...records].sort((a, b) => a.domain.localeCompare(b.domain) || a.id.localeCompare(b.id) || a.source.localeCompare(b.source));
}

function sortIssues(issues: ClassificationIssue[]): ClassificationIssue[] {
  return [...issues].sort((a, b) => a.domain.localeCompare(b.domain) || (a.id ?? "").localeCompare(b.id ?? "") || a.code.localeCompare(b.code) || a.source.localeCompare(b.source));
}

/**
 * Deterministic, read-only classification over already-parsed input. The
 * function never mutates the snapshot or any record; callers may safely pass
 * objects read from the v2 registry or legacy recovery sources.
 */
export function classifyRecords(snapshot: ClassificationSnapshot): ClassificationReport {
  const records = sortRecords(snapshot.sources.flatMap((source) => source.records.map((record) => classifyOne(source, record, snapshot))));
  const issues: ClassificationIssue[] = [];
  const seen = new Map<string, ClassifiedRecord>();
  const projects = new Set(records.filter((record) => record.domain === "projects" && record.id).map((record) => record.id));
  const conversations = new Set(records.filter((record) => record.domain === "conversations" && record.id).map((record) => record.id));
  const tasks = new Set(records.filter((record) => record.domain === "tasks" && record.id).map((record) => record.id));

  for (const item of records) {
    const key = `${item.domain}:${item.id}`;
    if (item.id && seen.has(key)) {
      item.classification = "ambiguous";
      item.reasonCode = "duplicate-identifier";
      item.reason = reasonText(item.reasonCode);
      issues.push({ domain: item.domain, source: item.source, id: item.id, code: item.reasonCode, detail: item.reason });
    } else if (item.id) {
      seen.set(key, item);
    }

    const record = objectRecord(item.record);
    if (!record) continue;
    const projectId = typeof record.projectId === "string" ? record.projectId : undefined;
    const requiresProject = ["tasks", "knowledge", "documents", "memory"].includes(item.domain);
    if (requiresProject && !projectId) {
      issues.push({ domain: item.domain, source: item.source, id: item.id, code: "missing-project-reference", detail: reasonText("missing-project-reference") });
    } else if (projectId && !projects.has(projectId)) {
      issues.push({ domain: item.domain, source: item.source, id: item.id, code: "orphaned-project-reference", detail: reasonText("orphaned-project-reference") });
    }
    if (item.domain === "agents" && record.scope === "project" && !projectId) {
      issues.push({ domain: item.domain, source: item.source, id: item.id, code: "missing-project-reference", detail: reasonText("missing-project-reference") });
    }
    if (item.domain === "agents" && record.scope === "universal" && projectId) {
      issues.push({ domain: item.domain, source: item.source, id: item.id, code: "invalid-project-scope", detail: reasonText("invalid-project-scope") });
    }
    if (item.domain === "messages") {
      if (typeof record.conversationId !== "string" || !record.conversationId) {
        issues.push({ domain: item.domain, source: item.source, id: item.id, code: "missing-conversation-reference", detail: reasonText("missing-conversation-reference") });
      } else if (!conversations.has(record.conversationId)) {
        issues.push({ domain: item.domain, source: item.source, id: item.id, code: "orphaned-conversation-reference", detail: reasonText("orphaned-conversation-reference") });
      }
    }
    if (item.domain === "notifications" && record.taskCompletion) {
      const completion = objectRecord(record.taskCompletion);
      if (!completion?.taskId) {
        issues.push({ domain: item.domain, source: item.source, id: item.id, code: "missing-source-reference", detail: reasonText("missing-source-reference") });
      } else if (!tasks.has(String(completion.taskId))) {
        issues.push({ domain: item.domain, source: item.source, id: item.id, code: "orphaned-source-reference", detail: reasonText("orphaned-source-reference") });
      }
    }
  }

  const counts = { "user-owned": 0, system: 0, fixture: 0, ambiguous: 0 } satisfies Record<RecordClassification, number>;
  for (const record of records) counts[record.classification] += 1;
  return { records, issues: sortIssues(issues), counts };
}

export interface ClassificationStorageReader {
  getItem(key: string): string | null;
}

export interface ClassificationStorageKeys {
  authoritative: string;
  legacy: string;
  conversations: string;
  notifications: string;
  projects?: string;
  createdProjects?: string;
  tasks?: string;
  knowledge?: string;
  memory?: string;
  agents?: string;
}

function parseArray(raw: string | null): unknown[] {
  if (raw == null) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function registrySources(name: string, raw: string | null): ClassificationSource[] {
  if (raw == null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return [];
    const root = parsed as Record<string, unknown>;
    const sources: ClassificationSource[] = [];
    const projects = Array.isArray(root.projects) ? root.projects : [];
    sources.push({ name, domain: "projects", records: projects });
    const universalAgents = Array.isArray(root.universalAgents) ? root.universalAgents : [];
    sources.push({ name: `${name}:universalAgents`, domain: "agents", records: universalAgents });
    for (const project of projects) {
      if (!project || typeof project !== "object") continue;
      const value = project as Record<string, unknown>;
      for (const domain of ["tasks", "documents", "memories", "agents"] as const) {
        if (Array.isArray(value[domain])) sources.push({ name: `${name}:${String(value.id)}:${domain}`, domain: domain === "memories" ? "memory" : domain === "documents" ? "knowledge" : domain, records: value[domain] });
      }
    }
    const orphans = root.orphans;
    if (orphans && typeof orphans === "object") {
      for (const domain of ["tasks", "documents", "memories", "agents"] as const) {
        const values = (orphans as Record<string, unknown>)[domain];
        if (Array.isArray(values)) sources.push({ name: `${name}:orphans:${domain}`, domain: domain === "memories" ? "memory" : domain === "documents" ? "knowledge" : domain, records: values });
      }
    }
    return sources;
  } catch {
    return [];
  }
}

/** Read supported browser-storage sources without writing, pruning, or migrating anything. */
export function readClassificationReport(reader: ClassificationStorageReader, keys: ClassificationStorageKeys, retiredFixtureIds: readonly string[] = [], retiredFixtureProjectIds: readonly string[] = []): ClassificationReport {
  const sources: ClassificationSource[] = [
    ...registrySources("project-registry:v2", reader.getItem(keys.authoritative)),
    ...registrySources("project-registry:legacy", reader.getItem(keys.legacy)),
    { name: "conversations", domain: "conversations", records: parseArray(reader.getItem(keys.conversations)) },
    { name: "notifications", domain: "notifications", records: parseArray(reader.getItem(keys.notifications)) },
  ];
  const optional: Array<[keyof ClassificationStorageKeys, ClassificationDomain, string]> = [
    ["projects", "projects", "projects:legacy"],
    ["createdProjects", "projects", "projects:created"],
    ["tasks", "tasks", "tasks:legacy"],
    ["knowledge", "knowledge", "knowledge:legacy"],
    ["memory", "memory", "memory:legacy"],
    ["agents", "agents", "agents:legacy"],
  ];
  for (const [key, domain, name] of optional) {
    const storageKey = keys[key];
    if (storageKey) sources.push({ name, domain, records: parseArray(reader.getItem(storageKey)) });
  }
  return classifyRecords({ sources, retiredFixtureIds, retiredFixtureProjectIds });
}
