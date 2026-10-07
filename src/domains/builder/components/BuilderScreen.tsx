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
import { GroupLabel } from "./GroupLabel";

/**
 * Builder mission-control screen. Shared by /builder and /builder/:id routes.
 * Surfaces are grouped by control intent — command, execution, observability,
 * environment — with group labels and spacing rather than nested containers.
 */
export function BuilderScreen({ buildId }: { buildId?: string } = {}) {
  const state = useBuilderState(buildId);
  const actions = useBuilderActions(state);
  const { artifactPreview, setArtifactPreview } = state;

  return (
    <TooltipProvider delayDuration={200}>
      <BuilderHeader state={state} actions={actions} />

      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 pt-5 pb-6 space-y-6">
        <section className="space-y-3">
          <GroupLabel>Build control</GroupLabel>
          <BuildIntelligence state={state} actions={actions} />
          <ProductPipeline state={state} />
        </section>

        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <section className="space-y-3">
              <GroupLabel>Build execution</GroupLabel>
              <StageWorkspace state={state} />
              <AIRouter state={state} actions={actions} />
              <AgentOrchestra state={state} />
            </section>
            <section className="space-y-3">
              <GroupLabel>Build observability</GroupLabel>
              <BuildActivity state={state} />
              <BuildHealth state={state} actions={actions} />
            </section>
          </div>

          <aside className="space-y-3">
            <GroupLabel>Environment</GroupLabel>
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
