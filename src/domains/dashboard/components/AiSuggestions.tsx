import { ArrowUpRight, Sparkles } from "lucide-react";
import { aiSuggestions } from "../data/dashboard.mock";

export function AiSuggestions() {
  return (
    <div className="rounded-xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-5">
      <Sparkles className="h-4 w-4 text-primary" />
      <h3 className="mt-3 text-sm font-medium">AI suggestions</h3>
      <p className="text-xs text-muted-foreground">Personalized for your workflow</p>
      <div className="mt-4 space-y-2">
        {aiSuggestions.map((s) => (
          <button key={s} className="w-full text-left rounded-lg border border-border bg-background/50 px-3 py-2.5 text-xs hover:bg-accent transition-colors flex items-center justify-between group">
            <span>{s}</span>
            <ArrowUpRight className="h-3 w-3 text-muted-foreground group-hover:text-foreground" />
          </button>
        ))}
      </div>
    </div>
  );
}
