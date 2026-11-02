import { useEffect, useRef } from "react";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { ChatComposer } from "./ChatComposer";
import { ChatMessage } from "./ChatMessage";
import { EmptyChat } from "./EmptyChat";
import type { AiMode, Artifact, Conversation, Message, MessageFeedback } from "../types/workspace.types";
import type { ChatDraft } from "../hooks/useChatDrafts";

/** The assistant reply this chat can answer again, in place: its own user prompt. */
function promptFor(messages: Message[], index: number): string | undefined {
  const prev = messages[index - 1];
  return prev && prev.role === "user" && prev.content ? prev.content : undefined;
}

export function ChatThread({
  conversation, mode, draft, onDraftText, onDraftAttachments, onSend, onShare, onOpenArtifact,
  onFeedback, streaming, onStop, onRetry,
}: {
  conversation: Conversation;
  mode: AiMode;
  draft: ChatDraft;
  onDraftText: (v: string) => void;
  onDraftAttachments: (v: Message["attachments"]) => void;
  onSend: (text: string, attachments?: Message["attachments"]) => void;
  onShare: () => void;
  onOpenArtifact: (a: Artifact) => void;
  onFeedback: (conversationId: string, replyId: string, feedback: MessageFeedback | null) => boolean;
  streaming: boolean;
  onStop: () => void;
  onRetry: (conversationId: string, replyId: string, userText: string) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [conversation.messages]);

  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const isLastStreaming = lastMessage?.role === "assistant" && lastMessage.pending === true;

  return (
    <>
      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-[820px] px-4 sm:px-8 py-10 space-y-10">
          <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
            Replies here are generated locally from canned text — no model is connected, and Arvo takes no
            action in your workspace.
          </p>
          {conversation.messages.length === 0 && <EmptyChat mode={mode} onPick={onDraftText} />}
          {conversation.messages.map((m, idx) => {
            const userText = m.role === "assistant" ? promptFor(conversation.messages, idx) : undefined;
            return (
              <ChatMessage
                key={m.id}
                message={m}
                onOpenArtifact={onOpenArtifact}
                onShare={onShare}
                onFeedback={(fb) => onFeedback(conversation.id, m.id, fb)}
                streaming={m.id === lastMessage?.id && isLastStreaming}
                onRegenerate={
                  userText && !m.pending ? () => onRetry(conversation.id, m.id, userText) : undefined
                }
                onRetry={
                  m.interrupted
                    ? () => onRetry(conversation.id, m.id, conversation.messages[idx - 1]?.content ?? "")
                    : undefined
                }
              />
            );
          })}
          <div ref={endRef} />
        </div>
      </ScrollArea>
      <ChatComposer
        mode={mode}
        onSend={onSend}
        input={draft.text}
        setInput={onDraftText}
        attachments={draft.attachments}
        setAttachments={onDraftAttachments}
        streaming={streaming}
        onStop={onStop}
      />
    </>
  );
}
