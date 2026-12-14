import { Sparkles, ChevronRight } from "lucide-react";
import { SidePanel } from "./SidePanel";
import type { BuilderState } from "../hooks/useBuilderState";
import type { useBuilderActions } from "../hooks/useBuilderActions";

/**
 * Safely renders text with markdown-style **bold** support.
 * Parses the text and renders bold segments as <strong> elements.
 * This prevents XSS by never using dangerouslySetInnerHTML.
 */
function renderTextWithBold(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let currentIdx = 0;

  // Match **text** patterns (non-greedy)
  const regex = /\*\*([^*]+)\*\*/g;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // Add text before the match
    if (match.index > currentIdx) {
      parts.push(text.slice(currentIdx, match.index) as React.ReactNode);
    }
    // Add the bold text
    parts.push(<strong key={currentIdx + match.index} className="text-foreground font-medium">{match[1]}</strong>);
    currentIdx = match.index + match[0].length;
  }

  // Add any remaining text
  if (currentIdx < text.length) {
    parts.push(text.slice(currentIdx) as React.ReactNode);
  }

  return parts.length === 0 ? null : parts;
}

export function Recommendations({ state, actions }: { state: BuilderState; actions: ReturnType<typeof useBuilderActions> }) {
  const { recos, savedRecos } = state;
  const { acceptReco, saveReco, dismissReco } = actions;

  return (
    <SidePanel title="AI Recommendations" icon={Sparkles}>
      <div className="space-y-0.5">
        {recos.map(r => (
          <div key={r.id} className="group rounded-md px-2.5 py-2 hover:bg-accent/40 transition-colors">
            <div className="flex items-start gap-2">
              <ChevronRight className="h-3 w-3 text-primary mt-0.5 shrink-0" />
              <p className="flex-1 text-[11px] leading-relaxed text-muted-foreground">
                {renderTextWithBold(r.text)}
              </p>
            </div>
            <div className="mt-1.5 pl-5 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="text-[10px] text-primary hover:underline" onClick={() => acceptReco(r.id)}>Accept</button>
              <button className="text-[10px] text-muted-foreground hover:text-foreground" onClick={() => saveReco(r.id)}>Save</button>
              <button className="text-[10px] text-muted-foreground hover:text-destructive" onClick={() => dismissReco(r.id)}>Dismiss</button>
            </div>
          </div>
        ))}
        {recos.length === 0 && (
          <p className="px-2.5 py-3 text-[11px] text-muted-foreground">
            {savedRecos.length > 0 ? `${savedRecos.length} saved for later.` : "All caught up."}
          </p>
        )}
      </div>
    </SidePanel>
  );
}