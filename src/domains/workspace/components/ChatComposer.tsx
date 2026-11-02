import { useEffect, useRef, useState } from "react";
import { Send, Square, Paperclip, Mic, FileText, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { AI_MODES, SLASH_COMMANDS } from "../data/workspace.mock";
import type { AiMode, Message } from "../types/workspace.types";

export function ChatComposer({ mode, onSend, input, setInput, attachments, setAttachments, streaming, onStop }: {
  mode: AiMode;
  onSend: (text: string, attachments?: Message["attachments"]) => void;
  input: string;
  setInput: (v: string) => void;
  attachments: Message["attachments"];
  setAttachments: (v: Message["attachments"]) => void;
  streaming: boolean;
  onStop: () => void;
}) {
  const [showSlash, setShowSlash] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const currentMode = AI_MODES.find((m) => m.id === mode)!;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 220) + "px";
  }, [input]);

  const submit = () => {
    if (streaming) return;
    const hasFiles = !!attachments && attachments.length > 0;
    if (!input.trim() && !hasFiles) return;
    // An attachment with no text is exactly that: no prompt is invented for it.
    onSend(input.trim(), hasFiles ? attachments : undefined);
    setInput("");
    setAttachments(undefined);
    setShowSlash(false);
  };

  const onFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const next = Array.from(files).map((f) => ({ name: f.name, size: `${(f.size / 1024).toFixed(1)} KB`, type: f.type || "file" }));
    setAttachments([...(attachments ?? []), ...next]);
    toast.success(`${next.length} file${next.length > 1 ? "s" : ""} attached`);
  };

  return (
    <div
      className={`border-t border-border bg-background/80 backdrop-blur-sm p-3 sm:p-5 shrink-0 transition-colors ${dragOver ? "bg-primary/5" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); onFiles(e.dataTransfer.files); }}
    >
      <div className="mx-auto max-w-[820px]">
        {attachments && attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {attachments.map((a, i) => (
              <div key={i} className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-[11px]">
                <FileText className="h-3 w-3 text-muted-foreground" />
                <span className="truncate max-w-[180px]">{a.name}</span>
                <span className="text-muted-foreground font-mono">{a.size}</span>
                <button onClick={() => setAttachments(attachments.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive">
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        {showSlash && (
          <div className="mb-2 rounded-xl border border-border bg-popover shadow-lg overflow-hidden">
            <p className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">Slash commands</p>
            <div className="py-1">
              {SLASH_COMMANDS.map((s) => (
                <button
                  key={s.cmd}
                  onClick={() => { setInput(s.cmd + " "); setShowSlash(false); textareaRef.current?.focus(); }}
                  className="flex w-full items-center gap-3 px-3 py-1.5 text-left text-xs hover:bg-accent transition-colors"
                >
                  <span className="font-mono text-primary">{s.cmd}</span>
                  <span className="text-muted-foreground">{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className={`relative rounded-2xl border bg-card transition-all ${dragOver ? "border-primary/60" : "border-border focus-within:border-primary/50 focus-within:shadow-glow"}`}>
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => { setInput(e.target.value); setShowSlash(e.target.value.startsWith("/") && e.target.value.length <= 6); }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
              if (e.key === "Escape") setShowSlash(false);
            }}
            placeholder={currentMode.placeholder}
            className="min-h-[76px] max-h-[220px] resize-none border-0 bg-transparent px-4 pt-3.5 pb-10 text-sm focus-visible:ring-0"
          />
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
            <div className="flex items-center gap-0.5">
              <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => fileRef.current?.click()} title="Attach file"><Paperclip className="h-3.5 w-3.5" /></Button>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowSlash((v) => !v)} title="Slash commands">
                <span className="text-[11px] font-mono text-muted-foreground">/</span>
              </Button>
              <Button variant="ghost" size="icon" className="h-7 w-7" disabled title="Voice input is not available in demo mode">
                <Mic className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              {streaming ? (
                <span className="text-[10px] font-medium text-muted-foreground">Generating</span>
              ) : (
                <kbd className="hidden sm:inline-flex h-5 items-center rounded border border-border bg-background/60 px-1.5 text-[9px] font-mono text-muted-foreground">↵ Send</kbd>
              )}
              {streaming ? (
                <Button size="icon" variant="outline" className="h-7 w-7" onClick={onStop} aria-label="Stop generating" title="Stop generating">
                  <Square className="h-2.5 w-2.5 fill-current" />
                </Button>
              ) : (
                <Button size="icon" className="h-7 w-7" onClick={submit} disabled={!input.trim() && (!attachments || attachments.length === 0)}>
                  <Send className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>
        </div>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          {currentMode.label} mode · drag files, type <span className="font-mono text-foreground/70">/</span> for commands
        </p>
      </div>
    </div>
  );
}
