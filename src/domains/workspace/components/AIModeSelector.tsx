import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
} from "@/shared/ui/dropdown-menu";
import { AI_MODES } from "../data/workspace.mock";
import type { AiMode } from "../types/workspace.types";

export function AIModeSelector({ mode, onModeChange }: { mode: AiMode; onModeChange: (m: AiMode) => void }) {
  const currentMode = AI_MODES.find((m) => m.id === mode)!;
  const ModeIcon = currentMode.icon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-all hover:brightness-110 ${currentMode.tone}`}>
          <ModeIcon className="h-3 w-3" />
          <span>{currentMode.label}</span>
          <ChevronDown className="h-2.5 w-2.5 opacity-60" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">AI mode</DropdownMenuLabel>
        {AI_MODES.map((m) => {
          const Icon = m.icon;
          return (
            <DropdownMenuItem key={m.id} onClick={() => { onModeChange(m.id); toast(`Mode: ${m.label}`); }}>
              <Icon className="mr-2 h-3.5 w-3.5" />
              <span className="text-xs flex-1">{m.label}</span>
              <span className="text-[10px] text-muted-foreground">{m.hint}</span>
              {m.id === mode && <span className="ml-2 h-1.5 w-1.5 rounded-full bg-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
