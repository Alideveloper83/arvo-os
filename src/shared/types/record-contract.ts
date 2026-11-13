/**
 * Shared production record conventions.
 *
 * The current browser stores still expose legacy-compatible shapes. These
 * types describe the durable contract that authenticated repositories must
 * satisfy without changing or rewriting those stores. Migration adapters may
 * accept legacy records, but they must not treat missing ownership as proof of
 * ownership or silently discard unknown fields.
 */

export const RECORD_CONTRACT_VERSION = 1 as const;

export type RecordOrigin = "user" | "system" | "migration" | "fixture";

/** ISO-8601 timestamp represented as a string at the type boundary. */
export type IsoTimestamp = string;

/** Every durable user-owned record has this lifecycle and concurrency base. */
export interface UserOwnedRecord {
  id: string;
  userId: string;
  origin: RecordOrigin;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  revision: number;
  deletedAt?: IsoTimestamp;
}

/** A project relationship is explicit and validated by the repository. */
export interface ProjectOwnedRecord {
  projectId: string;
}

/** A record that may be global or project-scoped. */
export interface ProjectScopedRecord {
  projectId?: string;
}

/** Durable messages are records in their own right, even if legacy storage embeds them. */
export interface ConversationMessageRecord extends UserOwnedRecord {
  conversationId: string;
  role: "user" | "assistant";
  content: string;
}

/** Compatibility boundary for records read before ownership was introduced. */
export interface LegacyCompatibleRecord {
  id: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  revision?: unknown;
  deletedAt?: unknown;
  [field: string]: unknown;
}

export type RecordValidationFailure =
  | "missing-id"
  | "missing-user-id"
  | "missing-origin"
  | "invalid-origin"
  | "invalid-created-at"
  | "invalid-updated-at"
  | "invalid-revision"
  | "invalid-deleted-at";

export type RecordValidationResult =
  | { ok: true }
  | { ok: false; reason: RecordValidationFailure };

function isTimestamp(value: unknown): value is IsoTimestamp {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

/** Validate the shared durable-record portion without inspecting domain fields. */
export function validateUserOwnedRecord(value: unknown): RecordValidationResult {
  if (!value || typeof value !== "object") return { ok: false, reason: "missing-id" };
  const record = value as Partial<UserOwnedRecord>;
  if (typeof record.id !== "string" || record.id.length === 0) return { ok: false, reason: "missing-id" };
  if (typeof record.userId !== "string" || record.userId.length === 0) return { ok: false, reason: "missing-user-id" };
  if (record.origin === undefined) return { ok: false, reason: "missing-origin" };
  if (record.origin !== "user" && record.origin !== "system" && record.origin !== "migration" && record.origin !== "fixture") {
    return { ok: false, reason: "invalid-origin" };
  }
  if (!isTimestamp(record.createdAt)) return { ok: false, reason: "invalid-created-at" };
  if (!isTimestamp(record.updatedAt)) return { ok: false, reason: "invalid-updated-at" };
  if (typeof record.revision !== "number" || !Number.isInteger(record.revision) || record.revision < 0) {
    return { ok: false, reason: "invalid-revision" };
  }
  if (record.deletedAt !== undefined && !isTimestamp(record.deletedAt)) {
    return { ok: false, reason: "invalid-deleted-at" };
  }
  return { ok: true };
}

/** Validate a project foreign-key shape without asserting ownership. */
export function hasProjectId(value: unknown): value is ProjectOwnedRecord {
  const projectId = value && typeof value === "object" ? (value as ProjectScopedRecord).projectId : undefined;
  return typeof projectId === "string" && projectId.length > 0;
}

/** Legacy records remain importable only as compatibility input, never as production records. */
export function isLegacyCompatibleRecord(value: unknown): value is LegacyCompatibleRecord {
  return !!value && typeof value === "object" && typeof (value as LegacyCompatibleRecord).id === "string" && (value as LegacyCompatibleRecord).id.length > 0;
}
