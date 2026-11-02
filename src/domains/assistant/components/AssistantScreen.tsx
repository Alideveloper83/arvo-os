import { Sparkles } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { Badge } from "@/shared/ui/badge";
import { AssistantSidebar } from "./AssistantSidebar";
import { AssistantSuggestions } from "./AssistantSuggestions";
import { AssistantThread } from "./AssistantThread";
import { AssistantComposer } from "./AssistantComposer";

export function AssistantScreen() {
  return (
    <div className="flex h-[calc(100vh-3rem)]">
      <AssistantSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <PageHeader
          title="AI Assistant"
          description="Sample screen · canned replies · no model connected"
          actions={<Badge variant="secondary" className="text-[10px]">Sample</Badge>}
        />

        <div className="flex-1 overflow-y-auto px-6 py-8">
          <div className="max-w-2xl mx-auto space-y-6">
            <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              Everything below is a fixed sample: the conversation, its figures and the suggestions are canned
              text. No model is connected, and nothing here reads or changes your workspace.
            </p>
            <div className="text-center py-8">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary/40 shadow-glow mb-4">
                <Sparkles className="h-5 w-5 text-primary-foreground" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">How can I help today?</h2>
              <p className="mt-1 text-sm text-muted-foreground">A canned sample answer — this build runs no model.</p>
            </div>

            <AssistantSuggestions />
            <AssistantThread />
          </div>
        </div>

        <AssistantComposer />
      </div>
    </div>
  );
}
