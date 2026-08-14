import { FileText, Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";

const docs = [
  { name: "arvo-prd.md", size: "12 KB", updated: "2d" },
  { name: "wireframes-v2.fig", size: "1.4 MB", updated: "4d" },
  { name: "research-notes.pdf", size: "248 KB", updated: "1w" },
  { name: "competitive-analysis.md", size: "8 KB", updated: "2w" },
];

export function ProjectDocuments() {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h3 className="text-sm font-medium">Documents</h3>
        <Button size="sm" className="h-7 text-[11px] gap-1"><Plus className="h-3 w-3" /> Upload</Button>
      </div>
      <ul className="divide-y divide-border">
        {docs.map((d) => (
          <li key={d.name} className="px-4 py-2.5 flex items-center gap-3 hover:bg-accent/20">
            <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="flex-1 text-[12.5px] truncate">{d.name}</span>
            <span className="text-[10px] text-muted-foreground font-mono shrink-0">{d.size}</span>
            <span className="text-[10px] text-muted-foreground font-mono w-12 text-right shrink-0">{d.updated} ago</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
