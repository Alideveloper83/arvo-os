import { useMemo } from "react";
import { parseBlocks, inline } from "../utils/workspace.utils";

export function StructuredResponse({ text }: { text: string }) {
  const blocks = useMemo(() => parseBlocks(text), [text]);
  return (
    <div className="space-y-3">
      {blocks.map((b, i) => {
        if (b.type === "heading")
          return <h4 key={i} className="text-[11px] uppercase tracking-widest text-muted-foreground font-mono pt-1">{b.text}</h4>;
        if (b.type === "list")
          return (
            <ul key={i} className="space-y-1.5">
              {b.items.map((it, j) => (
                <li key={j} className="flex gap-2.5">
                  <span className="mt-1.5 h-1 w-1 rounded-full bg-primary/70 shrink-0" />
                  <span className="text-[13.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: inline(it) }} />
                </li>
              ))}
            </ul>
          );
        if (b.type === "code")
          return (
            <pre key={i} className="rounded-lg border border-border bg-muted/40 p-3 text-[12px] font-mono overflow-x-auto"><code>{b.text}</code></pre>
          );
        return <p key={i} className="text-[13.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: inline(b.text) }} />;
      })}
    </div>
  );
}
