import { PageHeader } from "@/shared/components/page-header";
import { Badge } from "@/shared/ui/badge";
import { AssistantSidebar } from "./AssistantSidebar";
import { AssistantComposer } from "./AssistantComposer";

export function AssistantScreen() {
  return <div className="flex h-[calc(100vh-3rem)]">
    <AssistantSidebar />
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader title="AI Assistant" description="Unavailable — no AI provider is connected." actions={<Badge variant="secondary" className="text-[10px]">Unavailable</Badge>} />
      <div className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="max-w-md rounded-xl border border-dashed border-border p-8 text-center">
          <h2 className="text-lg font-semibold">AI execution is unavailable</h2>
          <p className="mt-2 text-sm text-muted-foreground">Connect a real AI service before sending prompts or saving assistant responses.</p>
        </div>
      </div>
      <AssistantComposer />
    </div>
  </div>;
}

