import { TooltipProvider } from "@/shared/ui/tooltip";
import { useBuilderState } from "../hooks/useBuilderState";
import { useBuilderActions } from "../hooks/useBuilderActions";
import { BuilderHeader } from "./BuilderHeader";
import { BuildIntelligence } from "./BuildIntelligence";
import { ProductPipeline } from "./ProductPipeline";
import { StageWorkspace } from "./StageWorkspace";
import { AIRouter } from "./AIRouter";
import { AgentOrchestra } from "./AgentOrchestra";
import { BuildActivity } from "./BuildActivity";
import { BuildHealth } from "./BuildHealth";
import { Recommendations } from "./Recommendations";
import { BuildMemory } from "./BuildMemory";
import { ConnectedTools } from "./ConnectedTools";
import { QuickActions } from "./QuickActions";
import { ArtifactPreviewDialog } from "./ArtifactPreviewDialog";

/** Builder mission-control screen. Shared by /builder and /builder/:id routes. */
export function BuilderScreen({ buildId }: { buildId?: string } = {}) {
  const state = useBuilderState();
  const actions = useBuilderActions(state);
  const { artifactPreview, setArtifactPreview } = state;

  void buildId; // Reserved for future per-build data loading.

  return (
    <TooltipProvider delayDuration={200}>
      <BuilderHeader state={state} actions={actions} />

      <div className="p-6 space-y-5 max-w-[1600px]">
        <BuildIntelligence state={state} actions={actions} />
        <ProductPipeline state={state} />

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
          <div className="space-y-5 min-w-0">
            <StageWorkspace state={state} />
            <AIRouter state={state} actions={actions} />
            <AgentOrchestra state={state} />
            <BuildActivity state={state} />
            <BuildHealth state={state} actions={actions} />
          </div>

          <aside className="space-y-4">
            <Recommendations state={state} actions={actions} />
            <BuildMemory state={state} />
            <ConnectedTools state={state} actions={actions} />
            <QuickActions state={state} actions={actions} />
          </aside>
        </div>
      </div>

      <ArtifactPreviewDialog artifact={artifactPreview} onOpenChange={() => setArtifactPreview(null)} />
    </TooltipProvider>
  );
}
