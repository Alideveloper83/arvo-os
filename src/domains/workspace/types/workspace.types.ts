export type ConvBucket = "today" | "yesterday" | "week" | "older";

export type ArtifactKind = "document" | "code" | "table" | "checklist";

export type Artifact = {
  id: string;
  type: ArtifactKind;
  title: string;
  body: string;
};

export type MessageRole = "user" | "assistant";

export type Message = {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  artifact?: Artifact;
  attachments?: { name: string; size: string; type: string }[];
};

export type Conversation = {
  id: string;
  title: string;
  pinned: boolean;
  updatedAt: string;
  bucket?: ConvBucket;
  model?: string;
  project?: string;
  preview?: string;
  messages: Message[];
};

export type MemoryItem = { id: string; label: string; value: string };
export type Skill = { id: string; name: string; description: string; enabled: boolean };
