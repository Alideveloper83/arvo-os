import { useState } from "react";
import { Plus, CheckSquare, Clock } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import type { TaskItem } from "../types/project.types";

export function ProjectTasks({ tasks }: { tasks: TaskItem[] }) {
  const [items, setItems] = useState(tasks);
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h3 className="text-sm font-medium">All tasks</h3>
        <Button size="sm" className="h-7 text-[11px] gap-1"><Plus className="h-3 w-3" /> Add task</Button>
      </div>
      <ul className="divide-y divide-border">
        {items.map((t) => (
          <li key={t.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-accent/20">
            <button onClick={() => setItems(items.map((x) => x.id === t.id ? { ...x, done: !x.done } : x))} className={`h-4 w-4 rounded border ${t.done ? "bg-primary border-primary" : "border-border"} grid place-items-center`}>
              {t.done && <CheckSquare className="h-3 w-3 text-primary-foreground" />}
            </button>
            <span className={`flex-1 text-[12.5px] truncate ${t.done ? "line-through text-muted-foreground" : ""}`}>{t.title}</span>
            <Badge variant="secondary" className={`text-[10px] ${t.priority === "high" ? "text-destructive" : ""}`}>{t.priority}</Badge>
            <span className="text-[10px] text-muted-foreground font-mono w-16 text-right shrink-0"><Clock className="inline h-3 w-3 mr-0.5" />{t.due}</span>
          </li>
        ))}
        {items.length === 0 && <li className="px-4 py-10 text-center text-xs text-muted-foreground">No tasks yet</li>}
      </ul>
    </div>
  );
}

export function ProjectDocuments() {
  const docs = [
    { name: "arvo-prd.md", size: "12 KB", updated: "2d" },
    { name: "wireframes-v2.fig", size: "1.4 MB", updated: "4d" },
    { name: "research-notes.pdf", size: "248 KB", updated: "1w" },
    { name: "competitive-analysis.md", size: "8 KB", updated: "2w" },
  ];
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h3 className="text-sm font-medium">Documents</h3>
        <Button size="sm" className="h-7 text-[11px] gap-1"><Plus className="h-3 w-3" /> Upload</Button>
      </div>
      <ul className="divide-y divide-border">
        {docs.map((d) => (
          <li key={d.name} className="px-4 py-2.5 flex items-center gap-3 hover:bg-accent/20">
            <span className="flex-1 text-[12.5px] truncate">{d.name}</span>
            <span className="text-[10px] text-muted-foreground font-mono shrink-0">{d.size}</span>
            <span className="text-[10px] text-muted-foreground font-mono w-12 text-right shrink-0">{d.updated} ago</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
