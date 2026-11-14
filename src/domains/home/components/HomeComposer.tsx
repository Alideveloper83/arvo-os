import { ArrowUp, Sparkles } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { quickActions } from "../data/home.ui";
import { HomeProjectScope } from "./HomeProjectScope";

type Props = {
  prompt: string;
  setPrompt: (v: string) => void;
  submit: () => void;
  applyQuickAction: (p: string) => void;
  taRef: React.RefObject<HTMLTextAreaElement | null>;
  agentsSummary: string;
  scopeProjects: readonly { id: string; name: string }[];
  scopeProjectId: string | undefined;
  scopeSuggested: boolean;
  selectScope: (projectId: string | undefined) => void;
};

export function HomeComposer({
  prompt, setPrompt, submit, applyQuickAction, taRef, agentsSummary,
  scopeProjects, scopeProjectId, scopeSuggested, selectScope,
}: Props) {
  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-b from-card to-card/60 shadow-elevated transition-all focus-within:border-primary/60 focus-within:shadow-glow">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border/50 px-3.5 pt-3 pb-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 px-2 py-1 text-[11px] text-foreground/80">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Local workspace
          </span>
          <span className="inline-flex min-w-0 items-center gap-1.5 px-2 py-1 text-[11px] text-muted-foreground">
            <Sparkles className="h-3 w-3 shrink-0" />
            <span>AI unavailable · no model connected</span>
          </span>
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

        <div className="flex items-center gap-1 px-2.5 pb-2.5">
          <div className="flex min-w-0 items-center gap-0.5">
            <HomeProjectScope
              projects={scopeProjects}
              projectId={scopeProjectId}
              suggested={scopeSuggested}
              onSelect={selectScope}
            />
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
