import { useEffect, useRef } from "react";
import { Mic, Send, Square } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { ProjectScopeSelect } from "./ProjectScopeSelect";

/**
 * The prompt box. It carries no affordance the demo cannot honour: no file
 * attach, no dropzone, no slash commands — a name typed into the box is text, and
 * text is what gets stored. The one control beside it is the project this chat is
 * addressed to, which the conversation store really does record.
 */
export function ChatComposer({
  onSend,
  input,
  setInput,
  streaming,
  onStop,
  scopeProjectId,
  fixedScope = false,
  onScopeSelect,
}: {
  onSend: (text: string) => boolean;
  input: string;
  setInput: (v: string) => void;
  streaming: boolean;
  onStop: () => void;
  scopeProjectId: string | undefined;
  /** A project's own Workspace is already inside that project: the scope shows, it does not change. */
  fixedScope?: boolean;
  onScopeSelect?: (projectId: string | undefined) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 220) + "px";
  }, [input]);

  const submit = () => {
    if (streaming) return;
    const text = input.trim();
    if (!text) return;
    // Unsent text is only erased once the registry has the exchange — a refused
    // write must leave the prompt intact for the user to retry.
    if (!onSend(text)) return;
    setInput("");
  };

  return (
    <div className="shrink-0 border-t border-border bg-background/80 p-3 backdrop-blur-sm sm:p-5">
      <div className="mx-auto max-w-[820px]" role="group" aria-label="Message composer">
        <div className="relative rounded-2xl border border-border bg-card transition-all focus-within:border-primary/50 focus-within:shadow-glow">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            aria-label="Message"
            placeholder="Ask Arvo about this workspace"
            className="min-h-[76px] max-h-[220px] resize-none border-0 bg-transparent px-4 pt-3.5 pb-10 text-sm focus-visible:ring-0"
          />
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                disabled
                title="Voice input is not available in demo mode"
              >
                <Mic className="h-3.5 w-3.5" />
              </Button>
              <ProjectScopeSelect
                scopeProjectId={scopeProjectId}
                fixed={fixedScope}
                onSelect={onScopeSelect}
              />
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {streaming ? (
                <>
                  <span className="text-[10px] font-medium text-muted-foreground">Generating</span>
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-7 w-7"
                    onClick={onStop}
                    aria-label="Stop generating"
                    title="Stop generating"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" />
                  </Button>
                </>
              ) : (
                <>
                  <kbd className="hidden h-5 items-center rounded border border-border bg-background/60 px-1.5 font-mono text-[9px] text-muted-foreground sm:inline-flex">
                    ↵ Send
                  </kbd>
                  <Button
                    size="icon"
                    className="h-7 w-7"
                    onClick={submit}
                    disabled={!input.trim()}
                    aria-label="Send message"
                    title="Send"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          AI replies are unavailable until a provider is connected. Your messages can still be saved locally.
        </p>
      </div>
    </div>
  );
}
