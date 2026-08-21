import type { LucideIcon } from "lucide-react";

export interface AssistantConversation {
  id: string;
  title: string;
  time: string;
}

export interface AssistantSuggestion {
  icon: LucideIcon;
  title: string;
  text: string;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  badges?: string[];
}
