import { Code, FileText, Search, Zap } from "lucide-react";
import type { AssistantConversation, AssistantSuggestion } from "../types/assistant.types";

export const assistantConversations: AssistantConversation[] = [
  { id: "c1", title: "Refactor agent runtime", time: "2m" },
  { id: "c2", title: "Draft Q3 OKRs", time: "1h" },
  { id: "c3", title: "Compare vector DBs", time: "3h" },
  { id: "c4", title: "Weekly review summary", time: "Yesterday" },
  { id: "c5", title: "Onboarding copy ideas", time: "2d" },
];

export const assistantSuggestions: AssistantSuggestion[] = [
  { icon: Code, title: "Explain this codebase", text: "Walk through the architecture and key modules." },
  { icon: FileText, title: "Summarize my notes", text: "Synthesize the last 7 days of knowledge captures." },
  { icon: Search, title: "Research a topic", text: "Search the web and cite sources." },
  { icon: Zap, title: "Automate a workflow", text: "Turn a repetitive task into an agent." },
];
