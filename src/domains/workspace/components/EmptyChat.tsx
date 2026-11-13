import { EXAMPLE_PROMPTS } from "../data/workspace-config";

/**
 * An empty thread. The prompts below are examples, not actions: choosing one puts
 * its text in the composer and sends nothing, because nothing here can answer a
 * request the user did not make.
 */
export function EmptyChat({ onPick }: { onPick: (p: string) => void }) {
  return (
    <div className="space-y-6 py-16 text-center">
      <div>
        <h3 className="text-lg font-semibold">Start a conversation</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Each chat persists in this browser as soon as you send its first message.
        </p>
      </div>
      <div className="mx-auto max-w-xl space-y-2 text-left">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Examples — inserts text, sends nothing
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {EXAMPLE_PROMPTS.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.text}
                onClick={() => onPick(p.text)}
                className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3 text-left transition-all hover:border-primary/40 hover:-translate-y-0.5"
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="text-xs">{p.text}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
