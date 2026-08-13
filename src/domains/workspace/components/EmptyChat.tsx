import { EMPTY_CHAT_PROMPTS, AI_MODES } from "../data/workspace.mock";
import type { AiMode } from "../types/workspace.types";

export function EmptyChat({ mode, onPick }: { mode: AiMode; onPick: (p: string) => void }) {
  const currentMode = AI_MODES.find((m) => m.id === mode)!;
  const ModeIcon = currentMode.icon;
  return (
    <div className="py-16 text-center space-y-6">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary/30 to-primary/0 ring-1 ring-inset ring-primary/20">
        <ModeIcon className="h-6 w-6 text-primary" />
      </div>
      <div>
        <h3 className="text-lg font-semibold">Direct your AI team</h3>
        <p className="text-xs text-muted-foreground mt-1">{currentMode.label} mode · {currentMode.hint}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-xl mx-auto">
        {EMPTY_CHAT_PROMPTS[mode].map((p, i) => {
          const Icon = p.icon;
          return (
            <button key={i} onClick={() => onPick(p.text)} className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3 text-left hover:border-primary/40 hover:-translate-y-0.5 transition-all">
              <Icon className="h-4 w-4 mt-0.5 text-primary shrink-0" />
              <span className="text-xs">{p.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
