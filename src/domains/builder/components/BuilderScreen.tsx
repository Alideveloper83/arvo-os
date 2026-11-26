import { PageHeader } from "@/shared/components/page-header";
import { Badge } from "@/shared/ui/badge";
import { CapabilityNotice } from "@/shared/components/capability-notice";

/** Builder structure remains available, but no build execution exists yet. */
export function BuilderScreen(_props: { buildId?: string } = {}) {
  return (
    <div>
      <PageHeader
        title="Forge"
        description="Unavailable — build execution is not connected."
        actions={
          <Badge variant="secondary" className="text-[10px]">
            Unavailable
          </Badge>
        }
      />
      <div className="p-6">
        <CapabilityNotice
          title="No build is running"
          description="Forge will show real build, artifact, deployment, and integration state after those capabilities are implemented."
        />
      </div>
    </div>
  );
}
