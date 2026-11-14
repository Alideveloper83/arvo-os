import { BookOpen, Eye, ListChecks, Search as SearchIcon, type LucideIcon } from "lucide-react";

export const EXAMPLE_PROMPTS: { icon: LucideIcon; text: string }[] = [
  { icon: ListChecks, text: "Draft a plan for the next milestone in this project" },
  { icon: SearchIcon, text: "Summarise what these chats cover so far" },
  { icon: BookOpen, text: "Explain how these conversations are stored in this browser" },
  { icon: Eye, text: "Review this prompt for anything missing before I send it" },
];
