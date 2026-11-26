import { PageHeader } from "@/shared/components/page-header";
import { Badge } from "@/shared/ui/badge";
import { CapabilityNotice } from "@/shared/components/capability-notice";
import { AssistantSidebar } from "./AssistantSidebar";
import { AssistantComposer } from "./AssistantComposer";

export function AssistantScreen() {
  return (
    <div className="flex h-[calc(100vh-3rem)]">
      <AssistantSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <PageHeader
          title="AI Assistant"
          description="Unavailable — no AI provider is connected."
          actions={
            <Badge variant="secondary" className="text-[10px]">
              Unavailable
            </Badge>
          }
        />
        <div className="flex flex-1 items-center justify-center px-6 py-8">
          <CapabilityNotice
            title="AI execution is unavailable"
            description="Connect a real AI service before sending prompts or saving assistant responses."
          />
        </div>
        <AssistantComposer />
      </div>
    </div>
  );
}
