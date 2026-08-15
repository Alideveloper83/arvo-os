import { Cpu, ChevronDown } from "lucide-react";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
} from "@/shared/ui/dropdown-menu";
import { MODELS } from "../data/workspace.mock";

export function ModelSelector({ model, onModelChange }: { model: string; onModelChange: (m: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors">
          <Cpu className="h-3 w-3 text-primary" />
          <span className="hidden sm:inline">{model}</span>
          <ChevronDown className="h-2.5 w-2.5 opacity-50" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Model</DropdownMenuLabel>
        {MODELS.map((m) => (
          <DropdownMenuItem key={m} onClick={() => onModelChange(m)}>
            <Cpu className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">{m}</span>
            {m === model && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
