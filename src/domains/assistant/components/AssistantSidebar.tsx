import { MessageSquare, Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { assistantConversations } from "../data/assistant.mock";

export function AssistantSidebar() {
  return (
    <aside className="hidden md:flex w-64 flex-col border-r border-border bg-sidebar/50">
      <div className="p-3 border-b border-border">
        <Button disabled aria-label="New chat — unavailable in this sample" title="New chat is unavailable in this sample." size="sm" className="w-full h-8 gap-1.5 justify-start"><Plus className="h-3.5 w-3.5" /> New chat</Button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        <div className="px-2 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">Recent</div>
        {assistantConversations.map((c, i) => (
          <button key={c.id} disabled aria-label={`${c.title} — sample conversation; switching unavailable`} title="Switching conversations is unavailable in this sample." className={`w-full text-left rounded-md px-2 py-2 text-xs transition-colors flex items-start gap-2 ${i === 0 ? "bg-accent" : "hover:bg-accent/50"}`}>
            <MessageSquare className="h-3 w-3 mt-0.5 text-muted-foreground shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="truncate">{c.title}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{c.time}</p>
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}
