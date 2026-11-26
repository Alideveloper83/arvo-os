import { CapabilityNotice } from "./capability-notice";

export function SurfacePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <div className="p-6">
      <CapabilityNotice title={title} description={description} compact />
    </div>
  );
}
