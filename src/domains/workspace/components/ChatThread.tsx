import { useEffect, useRef, useState } from "react";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { ChatComposer } from "./ChatComposer";
import { ChatMessage } from "./ChatMessage";
import { EmptyChat } from "./EmptyChat";
import { LiveAgentStrip } from "./LiveAgentStrip";
import { mockAIReply } from "../utils/workspace.utils";
import type { Agent, Artifact, AiMode, Conversation, Message } from "../types/workspace.types";

export function ChatThread({
  conversation, mode, onSend, onOpenArtifact, activeAgents, streaming,
}: {
  conversation: Conversation;
  mode: AiMode;
  onSend: (text: string, attachments?: Message["attachments"]) => void;
  onOpenArtifact: (a: Artifact) => void;
  activeAgents: Agent[];
  streaming: boolean;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [conversation.messages]);

  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const prevUserText = conversation.messages[conversation.messages.length - 2]?.content || "";
  const isLastStreaming = lastMessage?.role === "assistant" && lastMessage.content.length < mockAIReply(prevUserText).length;

  const workingAgents = activeAgents.filter((a) => a.status === "working" || a.status === "thinking");

  return (
    <>
      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-[820px] px-4 sm:px-8 py-10 space-y-10">
          {conversation.messages.length === 0 && <EmptyChat mode={mode} onPick={setInput} />}
          {conversation.messages.map((m, idx) => (
            <ChatMessage
              key={m.id}
              message={m}
              onOpenArtifact={onOpenArtifact}
              streaming={m.id === lastMessage?.id && isLastStreaming}
              onRegenerate={() => onSend(conversation.messages[idx - 1]?.content || "")}
            />
          ))}
          {streaming && workingAgents.length > 0 && <LiveAgentStrip agents={workingAgents} />}
          <div ref={endRef} />
        </div>
      </ScrollArea>
      <ChatComposer mode={mode} onSend={onSend} input={input} setInput={setInput} />
    </>
  );
}
