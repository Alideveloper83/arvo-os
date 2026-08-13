import { useMemo, useState } from "react";
import { useConversations } from "./useConversations";
import { useWorkspaceActions } from "./useWorkspaceActions";
import { agentsForMode, mockAIReply } from "../utils/workspace.utils";
import type { AiMode, Artifact } from "../types/workspace.types";

export function useWorkspaceState() {
  const { conversations, setConversations, activeId, setActiveId, active, updateConv, sendMessage } = useConversations();
  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [model, setModel] = useState("Claude Sonnet 4");
  const [mode, setMode] = useState<AiMode>("build");

  const actions = useWorkspaceActions({ conversations, setConversations, activeId, setActiveId, updateConv, model });

  const lastMessage = active.messages[active.messages.length - 1];
  const prevUserText = active.messages[active.messages.length - 2]?.content || "";
  const isStreaming = lastMessage?.role === "assistant" && lastMessage.content.length < mockAIReply(prevUserText).length;
  const activeAgents = useMemo(() => agentsForMode(mode, isStreaming), [mode, isStreaming]);

  return {
    conversations, activeId, setActiveId, active, sendMessage,
    artifact, setArtifact, fullscreen, setFullscreen,
    leftOpen, setLeftOpen, rightOpen, setRightOpen,
    model, setModel, mode, setMode,
    isStreaming, activeAgents,
    ...actions,
  };
}
