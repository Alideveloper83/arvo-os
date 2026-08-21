import { Hash, Search, Star } from "lucide-react";
import { Input } from "@/shared/ui/input";
import { knowledgeNotes } from "../data/knowledge.mock";

export function KnowledgeNotes() {
  return (
    <section className="col-span-12 md:col-span-9 lg:col-span-10 p-6">
      <div className="relative max-w-md mb-5">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Semantic search across your knowledge..." className="h-9 pl-8" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {knowledgeNotes.map((n) => (
          <article key={n.title} className="group rounded-xl border border-border bg-card p-5 hover:border-foreground/20 hover:bg-accent/20 transition-all cursor-pointer">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-sm font-medium leading-tight">{n.title}</h3>
              {n.starred && <Star className="h-3.5 w-3.5 fill-warning text-warning shrink-0" />}
            </div>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed line-clamp-2">{n.excerpt}</p>
            <div className="mt-4 flex items-center justify-between">
              <div className="flex gap-1">
                {n.tags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground font-mono">
                    <Hash className="h-2.5 w-2.5" />{t}
                  </span>
                ))}
              </div>
              <span className="text-[10px] text-muted-foreground">{n.updated}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
