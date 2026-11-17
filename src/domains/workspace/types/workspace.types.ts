import type { ConversationMessageRecord, ProjectScopedRecord, UserOwnedRecord } from "@/shared/types/record-contract";

export type ConvBucket = "today" | "yesterday" | "week" | "older";

export type ArtifactKind = "document" | "code" | "table" | "checklist";

export type Artifact = {
  id: string;
  type: ArtifactKind;
  title: string;
  body: string;
};

export type MessageRole = "user" | "assistant";

/** Reader's verdict on one assistant reply; absent means "not rated". */
export type MessageFeedback = "up" | "down";

export type Message = {
  id: string;
  origin?: import("@/shared/types/record-contract").RecordOrigin;
  role: MessageRole;
  content: string;
  createdAt: string;
  /** True while an unavailable reply request is still pending in this tab. */
  pending?: boolean;
  /** Stream ended before completion (cancelled, or the tab went away). Keeps whatever arrived. */
  interrupted?: boolean;
  feedback?: MessageFeedback;
  artifact?: Artifact;
};

export type Conversation = {
  id: string;
  origin?: import("@/shared/types/record-contract").RecordOrigin;
  title: string;
  pinned: boolean;
  /** ISO timestamp of the chat's last change; grouping is derived at read time. */
  updatedAt: string;
  /** ISO timestamp when the conversation was created (live data only). */
  createdAt?: string;
  archived?: boolean;
  bucket?: ConvBucket;
  /** Settings' stored preference, copied in at creation. Never a claim that a model ran. */
  model?: string;
  /** Canonical project scope; undefined = global Workspace conversation. */
  projectId?: string;
  /** Display name of `projectId`, denormalised at creation/migration. */
  project?: string;
  preview?: string;
  messages: Message[];
};


/** Production conversation contract; project scope remains optional. */
export type ConversationRecord = Omit<Conversation, "createdAt" | "projectId"> & UserOwnedRecord & ProjectScopedRecord;

/** Production message contract; legacy embedded messages are migration input. */
export type MessageRecord = ConversationMessageRecord & Pick<Message, "feedback" | "interrupted" | "artifact">;
