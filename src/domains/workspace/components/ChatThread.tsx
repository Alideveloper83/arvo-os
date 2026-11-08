import { useEffect, useRef } from "react";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { ChatComposer } from "./ChatComposer";
import { ChatMessage } from "./ChatMessage";
import { EmptyChat } from "./EmptyChat";
import type { Artifact, Conversation, MessageFeedback } from "../types/workspace.types";
import type { ChatDraft } from "../hooks/useSessionDraft";

export function ChatThread({
  conversation,
  draft,
  onDraftText,
  onSend,
  onShare,
  onOpenArtifact,
  onFeedback,
  onDeleteMessage,
  streaming,
  onStop,
  onRetry,
  scopeProjectId,
  fixedScope,
  onScopeSelect,
}: {
  conversation: Conversation;
  draft: ChatDraft;
  onDraftText: (v: string) => void;
  onSend: (text: string) => boolean;
  onShare: () => void;
  onOpenArtifact: (a: Artifact) => void;
  onFeedback: (
    conversationId: string,
    replyId: string,
    feedback: MessageFeedback | null,
  ) => boolean;
  onDeleteMessage: (conversationId: string, messageId: string, text: string) => void;
  streaming: boolean;
  onStop: () => void;
  onRetry: (conversationId: string, replyId: string, userText: string) => void;
  scopeProjectId: string | undefined;
  fixedScope: boolean;
  onScopeSelect: (projectId: string | undefined) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.messages]);

  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const isLastStreaming = lastMessage?.role === "assistant" && lastMessage.pending === true;

  return (
    <>
      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-[820px] px-4 sm:px-8 py-10 space-y-10">
          <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
            Replies here are generated locally from canned text — no model is connected, and Arvo
            takes no action in your workspace.
          </p>
          {conversation.messages.length === 0 && <EmptyChat onPick={onDraftText} />}
          {conversation.messages.map((m, idx) => {
            // An exchange whose answer is still arriving is not deletable: the reply
            // has no final text yet, so removing it would end the stream as a failed
            // write rather than as the choice the user made.
            const answerInFlight = conversation.messages[idx + 1]?.pending === true;
            return (
              <ChatMessage
                key={m.id}
                message={m}
                onOpenArtifact={onOpenArtifact}
                onShare={onShare}
                onFeedback={(fb) => onFeedback(conversation.id, m.id, fb)}
                onDelete={
                  m.role === "user" && !answerInFlight && !m.pending
                    ? () => onDeleteMessage(conversation.id, m.id, m.content)
                    : undefined
                }
                streaming={m.id === lastMessage?.id && isLastStreaming}
                onRetry={
                  m.interrupted
                    ? () =>
                        onRetry(
                          conversation.id,
                          m.id,
                          conversation.messages[idx - 1]?.content ?? "",
                        )
                    : undefined
                }
              />
            );
          })}
          <div ref={endRef} />
        </div>
      </ScrollArea>
      <ChatComposer
        onSend={onSend}
        input={draft.text}
        setInput={onDraftText}
        streaming={streaming}
        onStop={onStop}
        scopeProjectId={scopeProjectId}
        fixedScope={fixedScope}
        onScopeSelect={onScopeSelect}
      />
    </>
  );
}
