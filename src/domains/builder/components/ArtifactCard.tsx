import { Badge } from "@/shared/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/shared/ui/context-menu";
import { Eye, Copy, Loader2, CircleDot, Check } from "lucide-react";
import type { Artifact, ArtifactAction } from "../types/artifact.types";

function ArtifactBtn({ icon: Icon, label, onClick }: { icon: typeof Eye; label: string; onClick?: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label={label} onClick={onClick} className="h-6 w-6 grid place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
          <Icon className="h-3 w-3" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-[10px]">{label}</TooltipContent>
    </Tooltip>
  );
}

export function ArtifactCard({
  name, kind, updated, version, status, onAction,
}: Artifact & { onAction?: (action: ArtifactAction) => void }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="group rounded-lg border border-border bg-background/40 p-3 hover:border-foreground/20 hover:bg-background transition-all focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-medium truncate">{name}</p>
                {status === "generating" && <Loader2 className="h-3 w-3 animate-spin text-primary shrink-0" />}
                {status === "draft" && <CircleDot className="h-3 w-3 text-muted-foreground shrink-0" />}
                {status === "ready" && <Check className="h-3 w-3 text-success shrink-0" />}
              </div>
              <p className="text-[10px] font-mono text-muted-foreground mt-0.5 truncate">
                {kind} · {version} · {updated}
              </p>
            </div>
            <Badge variant="outline" className="text-[9px] h-4 px-1.5 shrink-0">{status}</Badge>
          </div>
          <div className="mt-2.5 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 [@media(pointer:coarse)]:opacity-100 transition-opacity">
            <ArtifactBtn icon={Eye} label="Preview" onClick={() => onAction?.("Preview")} />
            <ArtifactBtn icon={Copy} label="Copy" onClick={() => onAction?.("Copy")} />
          </div>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ContextMenuItem onClick={() => onAction?.("Preview")}><Eye className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Open</span></ContextMenuItem>
        <ContextMenuItem onClick={() => onAction?.("Copy")}><Copy className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Copy</span></ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
