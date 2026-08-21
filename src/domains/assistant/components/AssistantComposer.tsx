import { Paperclip, Send } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

export function AssistantComposer() {
  return (
    <div className="border-t border-border p-4 bg-background">
      <div className="max-w-2xl mx-auto">
        <div className="relative rounded-xl border border-border bg-card focus-within:border-foreground/30 transition-colors">
          <textarea
            placeholder="Message Arvo Agent..."
            rows={2}
            className="w-full resize-none bg-transparent px-4 py-3 text-sm outline-none placeholder:text-muted-foreground"
          />
          <div className="flex items-center justify-between px-2 pb-2">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-7 w-7"><Paperclip className="h-3.5 w-3.5" /></Button>
              <Badge variant="secondary" className="text-[10px] font-mono">arvo-1.0</Badge>
            </div>
            <Button size="sm" className="h-7 gap-1.5"><Send className="h-3 w-3" /> Send</Button>
          </div>
        </div>
        <p className="text-center text-[10px] text-muted-foreground mt-2">Arvo Agent can make mistakes. Verify important info.</p>
      </div>
    </div>
  );
}
