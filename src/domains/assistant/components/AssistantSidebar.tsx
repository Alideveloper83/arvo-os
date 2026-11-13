import { MessageSquare, Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";

export function AssistantSidebar() {
  return <aside className="hidden md:flex w-64 flex-col border-r border-border bg-sidebar/50">
    <div className="p-3 border-b border-border"><Button disabled aria-label="New chat unavailable" title="AI is not connected." size="sm" className="w-full h-8 gap-1.5 justify-start"><Plus className="h-3.5 w-3.5" /> New chat</Button></div>
    <div className="flex flex-1 items-center justify-center p-4 text-center"><div><MessageSquare className="mx-auto h-4 w-4 text-muted-foreground" /><p className="mt-2 text-xs text-muted-foreground">No assistant conversations.</p></div></div>
  </aside>;
}

