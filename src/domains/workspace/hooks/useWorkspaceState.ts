import { useState } from "react";
import { useChatDrafts } from "./useChatDrafts";
import { useConversations } from "./useConversations";
import { useWorkspaceActions } from "./useWorkspaceActions";
import { useProjects } from "@/domains/projects";
import type { AiMode, Artifact } from "../types/workspace.types";

export function useWorkspaceState(projectId?: string) {
  const [model, setModel] = useState("Claude Sonnet 4");
  const [mode, setMode] = useState<AiMode>("build");
  const { conversations, archivedChats, active, activeId, setActiveId, sendMessage, retryReply, stopStream, rateReply } =
    useConversations(projectId, model);
  const actions = useWorkspaceActions({ conversations, activeId, projectId, model, setActiveId });
  const { draft, setText: setDraftText, setAttachments: setDraftAttachments } = useChatDrafts(active?.id ?? "");
  const projects = useProjects();

  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  const lastMessage = active?.messages[active.messages.length - 1];
  const isStreaming = !!lastMessage && lastMessage.role === "assistant" && lastMessage.pending === true;

  const scopeProjectName = projectId ? projects.find((pr) => pr.id === projectId)?.name : undefined;
  const projectName = active ? (active.projectId ? projects.find((pr) => pr.id === active.projectId)?.name ?? active.project : active.project) : scopeProjectName;
  /** The project the context rail describes: the open chat's, else the mounted scope. */
  const scopeProjectId = active ? active.projectId : projectId;

  return {
    conversations, archivedChats, active, activeId, setActiveId, sendMessage, retryReply, stopStream, rateReply,
    projectName, scopeProjectId,
    draft, setDraftText, setDraftAttachments,
    artifact, setArtifact, fullscreen, setFullscreen,
    leftOpen, setLeftOpen, rightOpen, setRightOpen,
    model, setModel, mode, setMode,
    isStreaming,
    ...actions,
  };
}
