import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Plus, MoreHorizontal, Filter, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_app/projects")({
  head: () => ({ meta: [{ title: "Projects — Arvo" }] }),
  component: ProjectsPage,
});

const projects = [
  { name: "Arvo Landing v2", status: "In progress", progress: 72, tasks: 24, done: 17, team: ["AK", "JS", "MC"], color: "from-primary/30 to-primary/5" },
  { name: "Agent SDK", status: "In progress", progress: 45, tasks: 38, done: 17, team: ["JS", "DR"], color: "from-success/30 to-success/5" },
  { name: "Mobile companion", status: "Planning", progress: 12, tasks: 16, done: 2, team: ["MC"], color: "from-warning/30 to-warning/5" },
  { name: "Knowledge graph", status: "In progress", progress: 88, tasks: 12, done: 11, team: ["AK", "DR", "MC"], color: "from-fuchsia-500/30 to-fuchsia-500/5" },
  { name: "Onboarding flow", status: "Review", progress: 95, tasks: 9, done: 8, team: ["JS"], color: "from-cyan-500/30 to-cyan-500/5" },
  { name: "Public API", status: "Planning", progress: 5, tasks: 22, done: 1, team: ["AK", "DR"], color: "from-orange-500/30 to-orange-500/5" },
];

function ProjectsPage() {
  return (
    <div>
      <PageHeader
        title="Projects"
        description="6 active · 2 archived"
        actions={
          <>
            <Button variant="outline" size="sm" className="h-8 gap-1.5"><Filter className="h-3.5 w-3.5" /> Filter</Button>
            <Button size="sm" className="h-8 gap-1.5"><Plus className="h-3.5 w-3.5" /> New project</Button>
          </>
        }
      />
      <div className="p-6 space-y-5">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search projects..." className="h-9 pl-8" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {projects.map((p) => (
            <div key={p.name} className="group relative rounded-xl border border-border bg-card overflow-hidden hover:border-foreground/20 transition-all cursor-pointer">
              <div className={`h-20 bg-gradient-to-br ${p.color} border-b border-border/60 relative`}>
                <div className="absolute inset-0 bg-grid opacity-40" />
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <h3 className="font-medium text-sm truncate">{p.name}</h3>
                    <Badge variant="secondary" className="mt-1.5 text-[10px] h-4 px-1.5">{p.status}</Badge>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-muted-foreground">{p.done}/{p.tasks} tasks</span>
                    <span className="font-mono">{p.progress}%</span>
                  </div>
                  <Progress value={p.progress} className="h-1" />
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex -space-x-1.5">
                    {p.team.map((t) => (
                      <Avatar key={t} className="h-6 w-6 ring-2 ring-card">
                        <AvatarFallback className="text-[9px] bg-muted">{t}</AvatarFallback>
                      </Avatar>
                    ))}
                  </div>
                  <span className="text-[11px] text-muted-foreground">Updated 2h ago</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
