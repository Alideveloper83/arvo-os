import { FileText, Maximize2, Minimize2, Copy, Download, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { copyText } from "@/shared/utils/clipboard";
import { downloadTextFile, slugify } from "../utils/message-io";
import { StructuredResponse } from "./StructuredResponse";
import type { Artifact } from "../types/workspace.types";

export function ArtifactPanel({
  artifact,
  onClose,
  fullscreen,
  onToggleFullscreen,
}: {
  artifact: Artifact;
  onClose: () => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
}) {
  return (
    <div data-slot="artifact-panel" className="flex h-full w-full flex-col bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 h-11 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="grid h-6 w-6 place-items-center rounded bg-primary/15">
            <FileText className="h-3.5 w-3.5 text-primary" />
          </div>
          <h3 className="truncate text-sm font-medium">{artifact.title}</h3>
        </div>
        <div className="flex items-center gap-0.5">
          {/* Below lg the reader already fills the screen, so maximise has nothing to do. */}
          <Button
            variant="ghost"
            size="icon"
            className="hidden h-7 w-7 lg:inline-flex"
            onClick={onToggleFullscreen}
            title={fullscreen ? "Minimize artifact" : "Maximize artifact"}
          >
            {fullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            title="Copy artifact"
            onClick={() => {
              void copyText(artifact.body, "Copied artifact");
            }}
          >
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            title="Download artifact"
            onClick={() => {
              const filename = `${slugify(artifact.title, "arvo-artifact")}.md`;
              if (downloadTextFile(filename, artifact.body)) toast.success(`Saved ${filename}`);
              else toast.error("Couldn't download — the browser blocked the file.");
            }}
          >
            <Download className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onClose}
            title="Close artifact"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-6">
          <StructuredResponse text={artifact.body} />
        </div>
      </ScrollArea>
    </div>
  );
}
