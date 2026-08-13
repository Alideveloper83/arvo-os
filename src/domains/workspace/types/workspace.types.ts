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

export type AgentStatus = "working" | "thinking" | "queued" | "idle" | "done";
export type Agent = { id: string; name: string; role: string; status: AgentStatus; task?: string };

export type TimelineBucket = "today" | "yesterday" | "earlier";
export type TimelineEvent = {
  time: string;
  agent: string;
  action: string;
  status: "done" | "working" | "queued";
  bucket: TimelineBucket;
};

export type ResourceItem = { name: string; type: string; icon: import("lucide-react").LucideIcon };
export type HealthMetric = { label: string; value: number; tone: "primary" | "success" };
export type SlashCommand = { cmd: string; label: string };
