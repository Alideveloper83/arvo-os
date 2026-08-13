import type { ReactNode } from "react";
import type { Sparkles } from "lucide-react";

export function SidePanel({ title, icon: Icon, children }: { title: string; icon: typeof Sparkles; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-border">
        <Icon className="h-3 w-3 text-muted-foreground" />
        <h3 className="text-[10px] font-medium uppercase tracking-widest">{title}</h3>
      </div>
      <div className="p-3">{children}</div>
    </div>
  );
}
