import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Flag, Calendar } from "lucide-react";

export const Route = createFileRoute("/_app/tasks")({
  head: () => ({ meta: [{ title: "Tasks — Arvo" }] }),
  component: TasksPage,
});

const columns = [
  {
    name: "Backlog", count: 4,
    tasks: [
      { title: "Research vector DB providers", priority: "low", project: "Agent SDK", assignee: "JS", due: "Next week" },
      { title: "Audit accessibility on landing", priority: "med", project: "Landing v2", assignee: "MC", due: "Friday" },
      { title: "Draft public API spec", priority: "med", project: "API", assignee: "AK", due: "Jun 22" },
      { title: "Sketch mobile widgets", priority: "low", project: "Mobile", assignee: "MC", due: "—" },
    ],
  },
  {
    name: "In progress", count: 3,
    tasks: [
      { title: "Build sidebar nav component", priority: "high", project: "Landing v2", assignee: "AK", due: "Today" },
      { title: "Implement agent retry logic", priority: "high", project: "Agent SDK", assignee: "JS", due: "Tomorrow" },
      { title: "Add knowledge embeddings worker", priority: "med", project: "Knowledge", assignee: "DR", due: "Jun 18" },
    ],
  },
  {
    name: "In review", count: 2,
    tasks: [
      { title: "Onboarding step transitions", priority: "med", project: "Onboarding", assignee: "JS", due: "Today" },
      { title: "Skill graph zoom UX", priority: "low", project: "Knowledge", assignee: "MC", due: "Today" },
    ],
  },
  {
    name: "Done", count: 5,
    tasks: [
      { title: "Set up design tokens", priority: "high", project: "Landing v2", assignee: "AK", due: "Yesterday" },
      { title: "Wire up auth pages", priority: "med", project: "Landing v2", assignee: "AK", due: "Yesterday" },
    ],
  },
];

const priorityColor: Record<string, string> = {
  high: "text-destructive",
  med: "text-warning",
  low: "text-muted-foreground",
};

function TasksPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-3rem)]">
      <PageHeader
        title="Tasks"
        description="Drag to reorder · ⌘N to create"
        actions={<Button size="sm" className="h-8 gap-1.5"><Plus className="h-3.5 w-3.5" /> New task</Button>}
      />
      <div className="flex-1 overflow-x-auto p-6">
        <div className="flex gap-3 min-w-max h-full">
          {columns.map((col) => (
            <div key={col.name} className="w-72 flex flex-col rounded-xl border border-border bg-muted/20">
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-medium uppercase tracking-wider">{col.name}</h3>
                  <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">{col.count}</Badge>
                </div>
                <Button variant="ghost" size="icon" className="h-6 w-6"><Plus className="h-3 w-3" /></Button>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {col.tasks.map((t, i) => (
                  <div key={i} className="group rounded-lg border border-border bg-card p-3 hover:border-foreground/20 hover:shadow-card transition-all cursor-grab">
                    <div className="flex items-start gap-2">
                      <Checkbox className="mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm leading-snug">{t.title}</p>
                        <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                          <Badge variant="outline" className="h-4 px-1.5 text-[10px] font-normal">{t.project}</Badge>
                          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Calendar className="h-2.5 w-2.5" />{t.due}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <Flag className={`h-3 w-3 ${priorityColor[t.priority]}`} />
                      <Avatar className="h-5 w-5"><AvatarFallback className="text-[9px] bg-muted">{t.assignee}</AvatarFallback></Avatar>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
