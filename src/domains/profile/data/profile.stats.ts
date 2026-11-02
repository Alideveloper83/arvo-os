import { FolderKanban, CheckSquare, FileText, BrainCircuit } from "lucide-react";
import type { ProfileStat } from "../types/profile.types";

export interface ProfileStatSources {
  projectCount: number;
  tasksDone: number;
  knowledgeCount: number;
  memoryActive: number;
}

/** Every value here is derived from a real store — no decorative counts. */
export function buildProfileStats(sources: ProfileStatSources): ProfileStat[] {
  return [
    { label: "Projects", value: sources.projectCount, Icon: FolderKanban },
    { label: "Tasks done", value: sources.tasksDone, Icon: CheckSquare },
    { label: "Knowledge", value: sources.knowledgeCount, Icon: FileText },
    { label: "Memories", value: sources.memoryActive, Icon: BrainCircuit },
  ];
}
