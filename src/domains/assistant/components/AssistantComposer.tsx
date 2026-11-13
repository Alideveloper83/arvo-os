import { Send } from "lucide-react";
import { Button } from "@/shared/ui/button";

export function AssistantComposer() {
  return <div className="border-t border-border p-4 bg-background"><div className="max-w-2xl mx-auto">
    <div className="rounded-xl border border-border bg-card p-3"><p className="text-xs text-muted-foreground">Prompt composer unavailable — no AI provider is connected.</p><Button disabled className="mt-3 h-7 gap-1.5" size="sm"><Send className="h-3 w-3" /> Send unavailable</Button></div>
  </div></div>;
}

