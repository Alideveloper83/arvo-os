import { assistantSuggestions } from "../data/assistant.mock";

export function AssistantSuggestions() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {assistantSuggestions.map((s) => (
        <button key={s.title} disabled aria-label={`${s.title} — unavailable in this sample`} title="Suggestions are unavailable in this sample." className="text-left rounded-xl border border-border bg-card p-4 hover:border-foreground/20 hover:bg-accent/30 transition-all group">
          <s.icon className="h-4 w-4 text-primary" />
          <p className="mt-2 text-sm font-medium">{s.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{s.text}</p>
        </button>
      ))}
    </div>
  );
}
