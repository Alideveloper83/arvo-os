import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Copy } from "lucide-react";
import type { ArtifactPreview } from "../types/artifact.types";

export function ArtifactPreviewDialog({ artifact, onOpenChange }: { artifact: ArtifactPreview | null; onOpenChange: () => void }) {
  return (
    <Dialog open={!!artifact} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{artifact?.name}</DialogTitle>
          <DialogDescription>{artifact?.kind}</DialogDescription>
        </DialogHeader>
        <pre className="max-h-[60vh] overflow-y-auto rounded-lg border border-border bg-muted/30 p-4 text-xs whitespace-pre-wrap font-mono">
          {artifact?.body}
        </pre>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onOpenChange}>Close</Button>
          <Button size="sm" onClick={() => { navigator.clipboard?.writeText(artifact?.body || ""); toast.success("Copied to clipboard"); }}>
            <Copy className="h-3 w-3 mr-1.5" /> Copy
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
