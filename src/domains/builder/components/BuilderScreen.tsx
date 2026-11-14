import { PageHeader } from "@/shared/components/page-header";
import { Badge } from "@/shared/ui/badge";

/** Builder structure remains available, but no build execution exists yet. */
export function BuilderScreen(_props: { buildId?: string } = {}) {
  return <div>
    <PageHeader title="Forge" description="Unavailable — build execution is not connected." actions={<Badge variant="secondary" className="text-[10px]">Unavailable</Badge>} />
    <div className="p-6"><div className="mx-auto max-w-xl rounded-xl border border-dashed border-border p-8 text-center">
      <h2 className="text-lg font-semibold">No build is running</h2>
      <p className="mt-2 text-sm text-muted-foreground">Forge will show real build, artifact, deployment, and integration state after those capabilities are implemented.</p>
    </div></div>
  </div>;
}
