import { FolderKanban, Hammer, MessageSquare, Sparkles } from "lucide-react";
import type { ProfileStat } from "../types/profile.types";

export function buildProfileStats(projectCount: number): ProfileStat[] {
  return [
    { label: "Projects", value: projectCount, Icon: FolderKanban },
    { label: "Builds", value: 12, Icon: Hammer },
    { label: "Chats", value: 48, Icon: MessageSquare },
    { label: "AI actions", value: 341, Icon: Sparkles },
  ];
}
