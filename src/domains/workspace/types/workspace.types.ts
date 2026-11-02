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
  role: MessageRole;
  content: string;
  createdAt: string;
  /** True while a mock reply is still streaming in this tab. */
  pending?: boolean;
  /** Stream ended before completion (cancelled, or the tab went away). Keeps whatever arrived. */
  interrupted?: boolean;
  feedback?: MessageFeedback;
  artifact?: Artifact;
  attachments?: { name: string; size: string; type: string }[];
};

export type Conversation = {
  id: string;
  title: string;
  pinned: boolean;
  /** Relative labels ("2m ago") for seeds; ISO timestamps for live data. */
  updatedAt: string;
  /** ISO timestamp when the conversation was created (live data only). */
  createdAt?: string;
  archived?: boolean;
  bucket?: ConvBucket;
  model?: string;
  /** Canonical project scope; undefined = global Workspace conversation. */
  projectId?: string;
  /** Display name of `projectId`, denormalised at creation/migration. */
  project?: string;
  preview?: string;
  messages: Message[];
};

export type AiMode =
  | "build" | "research" | "plan" | "design" | "debug" | "review" | "deploy" | "brainstorm";

export type AiModeConfig = {
  id: AiMode;
  label: string;
  hint: string;
  icon: import("lucide-react").LucideIcon;
  tone: string;
  placeholder: string;
};

export type SlashCommand = { cmd: string; label: string };
