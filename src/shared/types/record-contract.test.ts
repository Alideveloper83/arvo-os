import type {
  ConversationMessageRecord,
  ProjectOwnedRecord,
  UserOwnedRecord,
} from "./record-contract.ts";
import { hasProjectId, isLegacyCompatibleRecord, validateUserOwnedRecord } from "./record-contract.ts";

const base = {
  id: "record-1",
  userId: "user-1",
  origin: "user",
  createdAt: "2026-11-12T00:00:00.000Z",
  updatedAt: "2026-11-12T00:00:00.000Z",
  revision: 0,
} satisfies UserOwnedRecord;

const projectRecord = {
  ...base,
  projectId: "project-1",
} satisfies UserOwnedRecord & ProjectOwnedRecord;

const message = {
  ...base,
  conversationId: "conversation-1",
  role: "assistant",
  content: "A durable message",
} satisfies ConversationMessageRecord;

void projectRecord;
void message;

if (!validateUserOwnedRecord(base).ok) {
  throw new Error("valid user-owned record rejected");
}

if (validateUserOwnedRecord({ ...base, revision: 1.5 }).ok) {
  throw new Error("fractional revision accepted");
}

if (validateUserOwnedRecord({ ...base, userId: "" }).ok) {
  throw new Error("empty ownership accepted");
}

if (!hasProjectId(projectRecord) || hasProjectId({ projectId: "" })) {
  throw new Error("project relationship contract failed");
}

if (!isLegacyCompatibleRecord({ id: "legacy-1", unknownField: true })) {
  throw new Error("legacy compatibility record rejected");
}

if (validateUserOwnedRecord({ ...base, deletedAt: "not-a-date" }).ok) {
  throw new Error("malformed deletion timestamp accepted");
}
