import { ArrowUp, Sparkles, ChevronRight, Paperclip, AtSign, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { quickActions } from "../data/home.ui";

type Props = {
  prompt: string;
  setPrompt: (v: string) => void;
  files: string[];
  removeFile: (i: number) => void;
  dragging: boolean;
  setDragging: (v: boolean) => void;
  onDrop: (e: React.DragEvent) => void;
  submit: () => void;
  applyQuickAction: (p: string) => void;
  taRef: React.RefObject<HTMLTextAreaElement | null>;
  agentsSummary: string;
};

export function HomeComposer({
  prompt, setPrompt, files, removeFile, dragging, setDragging, onDrop, submit, applyQuickAction, taRef, agentsSummary,
}: Props) {
  return (
    <>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`relative overflow-hidden rounded-2xl border bg-gradient-to-b from-card to-card/60 shadow-elevated transition-all focus-within:border-primary/60 focus-within:shadow-glow ${dragging ? "border-primary bg-primary/5" : "border-border/70"}`}
      >
        {dragging && (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-background/80 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-[12px] text-primary">
              <Upload className="h-4 w-4" /> Drop files to attach
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 border-b border-border/50 px-3.5 pt-3 pb-2">
          <button className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-foreground/80 transition-colors hover:bg-accent/60 hover:text-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Build mode
            <ChevronRight className="h-2.5 w-2.5 rotate-90 opacity-50" />
          </button>
          <span className="text-[10px] text-muted-foreground/40">·</span>
          <button className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground">
            <Sparkles className="h-3 w-3" />
            Claude Sonnet 4
          </button>
          <span className="ml-auto hidden font-mono text-[10px] text-muted-foreground/70 sm:inline">{agentsSummary}</span>
        </div>

        <Textarea
          ref={taRef}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          placeholder="What do you want to build, research, or ship today?"
          rows={3}
          className="min-h-[112px] resize-none overflow-hidden border-0 bg-transparent px-4 pt-3 pb-2 text-[15px] leading-relaxed placeholder:text-muted-foreground/60 focus-visible:ring-0"
        />

        {files.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-4 pb-2">
            {files.map((f, i) => (
              <span key={`${f}-${i}`} className="inline-flex max-w-[220px] items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 text-[10.5px] text-muted-foreground">
                <Paperclip className="h-2.5 w-2.5 shrink-0" />
                <span className="truncate">{f}</span>
                <button aria-label={`Remove ${f}`} onClick={() => removeFile(i)} className="shrink-0 rounded hover:text-foreground">
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1 px-2.5 pb-2.5">
          <div className="flex min-w-0 items-center gap-0.5">
            <Button variant="ghost" size="icon" aria-label="Attach files" className="h-8 w-8 text-muted-foreground" onClick={() => toast("Drag files onto the composer to attach")}>
              <Paperclip className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Mention a project" className="h-8 w-8 text-muted-foreground" onClick={() => applyQuickAction("@")}>
              <AtSign className="h-3.5 w-3.5" />
            </Button>
            <div className="mx-1 h-4 w-px bg-border" />
            <div className="flex items-center gap-0.5">
              {quickActions.map((a) => (
                <button
                  key={a.label}
                  onClick={() => applyQuickAction(a.prompt)}
                  className="hidden items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground md:inline-flex"
                >
                  <a.icon className="h-3 w-3" />
                  {a.label}
                </button>
              ))}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">
              <kbd className="rounded border border-border bg-background px-1 py-0.5 text-[10px]">↵</kbd> to send
            </span>
            <Button size="sm" className="h-8 gap-1.5 rounded-lg shadow-glow" onClick={submit} disabled={!prompt.trim()}>
              Ask Arvo
              <ArrowUp className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5 md:hidden">
        {quickActions.map((a) => (
          <button
            key={a.label}
            onClick={() => applyQuickAction(a.prompt)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <a.icon className="h-3 w-3" />
            {a.label}
          </button>
        ))}
      </div>
    </>
  );
}
