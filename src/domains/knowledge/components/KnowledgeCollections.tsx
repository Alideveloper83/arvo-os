import { Badge } from "@/shared/ui/badge";
import { knowledgeCollections, knowledgeTags } from "../data/knowledge.mock";

export function KnowledgeCollections() {
  return (
    <aside className="col-span-12 md:col-span-3 lg:col-span-2 border-r border-border p-4 space-y-5">
      <div>
        <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Collections</h4>
        <div className="space-y-0.5">
          {knowledgeCollections.map((c) => (
            <button key={c.name} className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs transition-colors ${c.active ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"}`}>
              <span className="flex items-center gap-2"><c.icon className="h-3.5 w-3.5" />{c.name}</span>
              <span className="font-mono text-[10px]">{c.count}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Tags</h4>
        <div className="flex flex-wrap gap-1">
          {knowledgeTags.map((t) => (
            <Badge key={t} variant="secondary" className="text-[10px] font-mono cursor-pointer hover:bg-accent">{t}</Badge>
          ))}
        </div>
      </div>
    </aside>
  );
}
