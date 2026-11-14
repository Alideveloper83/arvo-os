import { useState } from "react";
import { useConversations } from "./useConversations";
import { useSessionDraft } from "./useSessionDraft";
import { useSessionRails } from "./useSessionRails";
import { useWorkspaceActions } from "./useWorkspaceActions";
import { useProjectDirectory } from "@/app/read-models";
import type { Artifact } from "../types/workspace.types";

export function useWorkspaceState(projectId?: string) {
  // The scope the not-yet-created chat will take. Kept apart from `projectId`,
  // which decides what the rail lists, so choosing a project for a draft cannot
  // narrow the rail to it.
  const [draftProjectId, setDraftProjectId] = useState<string | undefined>(projectId);
  const { conversations, archivedChats, active, activeId, activeChatId, setActiveId, sendMessage, retryReply, stopStream, rateReply } =
    useConversations(projectId, draftProjectId);
  const actions = useWorkspaceActions({ conversations, activeId, setActiveId });
  const { draft, setText: setDraftText } = useSessionDraft(active?.id ?? "");
  const projects = useProjectDirectory();

  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const { leftOpen, rightOpen, setLeftOpen, setRightOpen } = useSessionRails();

  const lastMessage = active?.messages[active.messages.length - 1];
  const isStreaming = !!lastMessage && lastMessage.role === "assistant" && lastMessage.pending === true;

  const nameOf = (id?: string) => (id ? projects.find((pr) => pr.id === id)?.name : undefined);
  /** The project the context rail describes: the open chat's, else the mounted scope. */
  const scopeProjectId = active ? active.projectId : projectId;
  /** The project the composer is addressing: the open chat's, or the draft's pending scope. */
  const composerProjectId = active ? active.projectId : draftProjectId;
  const projectName = active
    ? (active.projectId ? nameOf(active.projectId) ?? active.project : active.project)
    : nameOf(composerProjectId);

  return {
    conversations, archivedChats, active, activeId, activeChatId, setActiveId, sendMessage, retryReply, stopStream, rateReply,
    projectName, scopeProjectId, composerProjectId, projects,
    draft, setDraftText, draftProjectId, setDraftProjectId,
    artifact, setArtifact, fullscreen, setFullscreen,
    leftOpen, setLeftOpen, rightOpen, setRightOpen,
    isStreaming,
    ...actions,
  };
}
