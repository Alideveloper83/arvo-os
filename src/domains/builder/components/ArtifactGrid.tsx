import { toast } from "sonner";
import { ArtifactCard } from "./ArtifactCard";
import type { Artifact, ArtifactPreview } from "../types/artifact.types";

export function ArtifactGrid({ items, onPreview }: { items: Artifact[]; onPreview: (p: ArtifactPreview) => void }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
      {items.map((a) => (
        <ArtifactCard key={a.name} {...a}
          onAction={(action) => {
            if (action === "Preview") onPreview({ name: a.name, kind: a.kind, body: `# ${a.name}\n\nType: ${a.kind}\nVersion: ${a.version}\n\n_Mock preview — this would render the real artifact._` });
            else if (action === "Copy") { navigator.clipboard?.writeText(a.name); toast.success(`Copied ${a.name}`); }
            else if (action === "Regenerate") toast.success(`Regenerating ${a.name}…`);
            else if (action === "Send to AI") toast.success(`Sent ${a.name} to AI Router`);
            else if (action === "Export") toast.success(`Exporting ${a.name}`);
            else if (action === "History") toast(`Version history for ${a.name}`);
          }}
        />
      ))}
    </div>
  );
}
