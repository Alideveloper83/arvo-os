import type { Artifact } from "../types/workspace.types";
import { ArtifactPanel } from "./ArtifactPanel";

export function WorkspaceArtifactOverlay({
  artifact,
  fullscreen,
  onClose,
  onToggleFullscreen,
}: {
  artifact: Artifact;
  fullscreen: boolean;
  onClose: () => void;
  onToggleFullscreen: () => void;
}) {
  return (
    <div
      className="absolute inset-0 z-30 flex justify-end bg-background/70 backdrop-blur-[2px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`flex h-full w-full flex-col border-l border-border bg-card shadow-xl ${fullscreen ? "" : "lg:w-[620px]"}`}
      >
        <ArtifactPanel
          artifact={artifact}
          onClose={onClose}
          fullscreen={fullscreen}
          onToggleFullscreen={onToggleFullscreen}
        />
      </div>
    </div>
  );
}
