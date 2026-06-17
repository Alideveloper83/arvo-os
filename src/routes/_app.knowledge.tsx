import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { FileText, Hash, Star, Plus, Search, BookOpen, Lightbulb, Bookmark } from "lucide-react";

export const Route = createFileRoute("/_app/knowledge")({
  head: () => ({ meta: [{ title: "Knowledge — Arvo" }] }),
  component: KnowledgePage,
});

const collections = [
  { name: "All notes", icon: FileText, count: 142, active: true },
  { name: "Starred", icon: Star, count: 18 },
  { name: "Bookmarks", icon: Bookmark, count: 64 },
  { name: "Ideas", icon: Lightbulb, count: 27 },
  { name: "Reading list", icon: BookOpen, count: 33 },
];

const tags = ["#ai", "#design", "#research", "#strategy", "#engineering", "#products"];

const notes = [
  { title: "Multi-agent orchestration patterns", excerpt: "Notes on planner/executor splits, hierarchical agents, and tool routing strategies...", tags: ["ai", "research"], updated: "2h ago", starred: true },
  { title: "Q3 product strategy", excerpt: "Three bets: knowledge graph, agent marketplace, mobile capture. Focus on retention before...", tags: ["strategy", "products"], updated: "Yesterday" },
  { title: "Design system principles", excerpt: "1. Clarity over cleverness. 2. Density when it earns it. 3. Motion serves meaning...", tags: ["design"], updated: "2d ago", starred: true },
  { title: "Reading: 'The Mom Test'", excerpt: "Key insight: ask about the past, not the future. Talk about specifics, not opinions...", tags: ["research"], updated: "3d ago" },
  { title: "Agent SDK architecture", excerpt: "Three layers: transport, runtime, tools. Each agent compiles to a state machine with...", tags: ["engineering", "ai"], updated: "5d ago" },
  { title: "Onboarding teardowns", excerpt: "Linear: 4 steps. Notion: 7 steps. Raycast: 0 steps (just open it)...", tags: ["design", "products"], updated: "1w ago" },
];

function KnowledgePage() {
  return (
    <div>
      <PageHeader
        title="Knowledge"
        description="Your second brain · 142 notes · 64 sources"
        actions={<Button size="sm" className="h-8 gap-1.5"><Plus className="h-3.5 w-3.5" /> New note</Button>}
      />
      <div className="grid grid-cols-12 gap-0">
        {/* Sidebar collections */}
        <aside className="col-span-12 md:col-span-3 lg:col-span-2 border-r border-border p-4 space-y-5">
          <div>
            <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Collections</h4>
            <div className="space-y-0.5">
              {collections.map((c) => (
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
              {tags.map((t) => (
                <Badge key={t} variant="secondary" className="text-[10px] font-mono cursor-pointer hover:bg-accent">{t}</Badge>
              ))}
            </div>
          </div>
        </aside>

        {/* Notes list */}
        <section className="col-span-12 md:col-span-9 lg:col-span-10 p-6">
          <div className="relative max-w-md mb-5">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Semantic search across your knowledge..." className="h-9 pl-8" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {notes.map((n) => (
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
      </div>
    </div>
  );
}
