import { useState } from "react";
import {
  FileText, Code as CodeIcon, ListChecks, Table as TableIcon, ChevronRight,
  Copy, RefreshCw, ThumbsUp, ThumbsDown, Share2, Download,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { StructuredResponse } from "./StructuredResponse";
import type { Artifact, Message } from "../types/workspace.types";

function MsgAction({ icon: Icon, label, onClick, active }: { icon: typeof Copy; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button onClick={onClick} title={label} className={`h-7 w-7 grid place-items-center rounded hover:bg-accent transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}>
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

export function ChatMessage({ message, onOpenArtifact, streaming, onRegenerate }: {
  message: Message; onOpenArtifact: (a: Artifact) => void; streaming?: boolean; onRegenerate: () => void;
}) {
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl bg-primary px-4 py-2.5 text-sm text-primary-foreground">
          {message.attachments && message.attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {message.attachments.map((a, i) => (
                <div key={i} className="flex items-center gap-1.5 rounded-md bg-primary-foreground/10 px-2 py-1 text-[11px]">
                  <FileText className="h-3 w-3" />{a.name}
                </div>
              ))}
            </div>
          )}
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        </div>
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
          {message.content ? <StructuredResponse text={message.content} /> :
            (streaming && <span className="inline-flex gap-1"><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse" /><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse [animation-delay:200ms]" /><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse [animation-delay:400ms]" /></span>)}
          {streaming && message.content && <span className="inline-block w-1.5 h-3.5 bg-foreground ml-0.5 animate-pulse align-middle" />}
        </div>
        {message.artifact && (
          <button onClick={() => onOpenArtifact(message.artifact!)} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-left hover:border-primary/40 hover:-translate-y-0.5 transition-all w-full max-w-md">
            <div className="grid h-9 w-9 place-items-center rounded-md bg-primary/15">
              {message.artifact.type === "document" && <FileText className="h-4 w-4 text-primary" />}
              {message.artifact.type === "code" && <CodeIcon className="h-4 w-4 text-primary" />}
              {message.artifact.type === "checklist" && <ListChecks className="h-4 w-4 text-primary" />}
              {message.artifact.type === "table" && <TableIcon className="h-4 w-4 text-primary" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{message.artifact.title}</p>
              <p className="text-[10px] text-muted-foreground capitalize">{message.artifact.type} · Click to open</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        )}
        {!streaming && message.content && (
          <div className="flex items-center gap-0.5 -ml-1 opacity-70 hover:opacity-100 transition-opacity">
            <MsgAction icon={Copy} label="Copy" onClick={() => { navigator.clipboard.writeText(message.content); toast("Copied to clipboard"); }} />
            <MsgAction icon={RefreshCw} label="Regenerate" onClick={onRegenerate} />
            <MsgAction icon={ThumbsUp} label="Like" active={feedback === "up"} onClick={() => { setFeedback("up"); toast("Thanks for the feedback"); }} />
            <MsgAction icon={ThumbsDown} label="Dislike" active={feedback === "down"} onClick={() => { setFeedback("down"); toast("Thanks for the feedback"); }} />
            <MsgAction icon={Share2} label="Share" onClick={() => toast("Share link copied")} />
            <MsgAction icon={Download} label="Export" onClick={() => toast("Exported as markdown")} />
          </div>
        )}
      </div>
    </div>
  );
}
