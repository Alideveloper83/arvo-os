import {
  FileText,
  Code as CodeIcon,
  ListChecks,
  Table as TableIcon,
  ChevronRight,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Share2,
  Download,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { copyText } from "@/shared/utils/clipboard";
import { StructuredResponse } from "./StructuredResponse";
import { downloadTextFile, slugify } from "../utils/message-io";
import type { Artifact, Message, MessageFeedback } from "../types/workspace.types";

function MsgAction({
  icon: Icon,
  label,
  onClick,
  pressed,
}: {
  icon: typeof Copy;
  label: string;
  onClick: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-pressed={pressed}
      className={`h-7 w-7 grid place-items-center rounded hover:bg-accent transition-colors ${
        pressed ? "text-primary" : "text-muted-foreground"
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

export function ChatMessage({
  message,
  onOpenArtifact,
  onShare,
  onFeedback,
  onDelete,
  streaming,
  onRetry,
}: {
  message: Message;
  onOpenArtifact: (a: Artifact) => void;
  onShare: () => void;
  onFeedback?: (feedback: MessageFeedback | null) => boolean;
  onDelete?: () => void;
  streaming?: boolean;
  onRetry?: () => void;
}) {
  const feedback = message.feedback ?? null;

  // Only announce success once the rating is actually in the registry; a refused
  // write is reported by the store hook and must not look like it stuck.
  const rate = (next: MessageFeedback) => {
    if (!onFeedback) return;
    const clearing = feedback === next;
    if (onFeedback(clearing ? null : next))
      toast(clearing ? "Feedback removed" : "Thanks for the feedback");
  };

  if (message.role === "user") {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="max-w-[80%] rounded-2xl bg-primary px-4 py-2.5 text-sm text-primary-foreground">
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        </div>
        {message.content && (
          <div
            role="group"
            aria-label="Your message actions"
            className="flex items-center gap-0.5 opacity-70 hover:opacity-100 transition-opacity"
          >
            <MsgAction
              icon={Copy}
              label="Copy"
              onClick={() => {
                void copyText(message.content, "Copied to clipboard");
              }}
            />
            {onDelete && <MsgAction icon={Trash2} label="Delete" onClick={onDelete} />}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <Avatar className="h-7 w-7 shrink-0 mt-0.5">
        <AvatarFallback className="bg-primary/20 text-primary text-[10px]">AI</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0 space-y-3">
        <div className="text-[14px] leading-[1.75] text-foreground/90">
          {message.content ? (
            <StructuredResponse text={message.content} />
          ) : (
            streaming && (
              <span className="inline-flex gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse" />
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse [animation-delay:200ms]" />
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse [animation-delay:400ms]" />
              </span>
            )
          )}
          {streaming && message.content && (
            <span className="inline-block w-1.5 h-3.5 bg-foreground ml-0.5 animate-pulse align-middle" />
          )}
        </div>
        {/* Attribution is part of the text, not of the toolbar: whoever reads the
            reply sees where it came from, even while it is still arriving. */}
        {message.content && (
          <p role="note" aria-label="Assistant reply status" className="text-[10px] text-muted-foreground">
            Assistant output is not connected to a model
          </p>
        )}
        {message.interrupted && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-2.5 py-1.5 text-[11px]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warning" />
            <span className="text-warning">
              {message.content
                ? "Interrupted — partial reply kept"
                : "Interrupted — stopped before any text"}
            </span>
            {onRetry && (
              <button
                onClick={onRetry}
                className="ml-auto rounded px-1.5 py-0.5 font-medium text-foreground hover:bg-warning/15 transition-colors"
              >
                Retry
              </button>
            )}
          </div>
        )}
        {message.artifact && (
          <button
            onClick={() => onOpenArtifact(message.artifact!)}
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-left hover:border-primary/40 hover:-translate-y-0.5 transition-all w-full max-w-md"
          >
            <div className="grid h-9 w-9 place-items-center rounded-md bg-primary/15">
              {message.artifact.type === "document" && (
                <FileText className="h-4 w-4 text-primary" />
              )}
              {message.artifact.type === "code" && <CodeIcon className="h-4 w-4 text-primary" />}
              {message.artifact.type === "checklist" && (
                <ListChecks className="h-4 w-4 text-primary" />
              )}
              {message.artifact.type === "table" && <TableIcon className="h-4 w-4 text-primary" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{message.artifact.title}</p>
              <p className="text-[10px] text-muted-foreground capitalize">
                {message.artifact.type} · Click to open
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        )}
        {!streaming && message.content && (
          <div
            role="group"
            aria-label="Message actions"
            className="flex items-center gap-0.5 -ml-1 opacity-70 hover:opacity-100 transition-opacity"
          >
            <MsgAction
              icon={Copy}
              label="Copy"
              onClick={() => {
                void copyText(message.content, "Copied to clipboard");
              }}
            />
            <MsgAction
              icon={ThumbsUp}
              label="Like"
              pressed={feedback === "up"}
              onClick={() => rate("up")}
            />
            <MsgAction
              icon={ThumbsDown}
              label="Dislike"
              pressed={feedback === "down"}
              onClick={() => rate("down")}
            />
            <MsgAction
              icon={Download}
              label="Export this message as Markdown"
              onClick={() => {
                const filename = `${slugify(message.content.split("\n")[0], "arvo-reply")}.md`;
                if (downloadTextFile(filename, message.content))
                  toast.success("Downloaded markdown file");
                else toast.error("Couldn't download — the browser blocked the file.");
              }}
            />
            <MsgAction icon={Share2} label="Open link to this chat" onClick={onShare} />
          </div>
        )}
      </div>
    </div>
  );
}
