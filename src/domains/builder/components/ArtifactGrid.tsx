import { copyText } from "@/shared/utils/clipboard";
import { ArtifactCard } from "./ArtifactCard";
import type { Artifact, ArtifactPreview } from "../types/artifact.types";

export function ArtifactGrid({ items, onPreview }: { items: Artifact[]; onPreview: (p: ArtifactPreview) => void }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
      {items.map((a) => (
        <ArtifactCard key={a.name} {...a}
          onAction={(action) => {
            const body = `# ${a.name}\n\nType: ${a.kind}\nVersion: ${a.version}\n\n_Preview unavailable until a real artifact is recorded._`;
            if (action === "Preview") onPreview({ name: a.name, kind: a.kind, body });
            else if (action === "Copy") void copyText(body, `Copied ${a.name}`);
          }}
        />
      ))}
    </div>
  );
}
