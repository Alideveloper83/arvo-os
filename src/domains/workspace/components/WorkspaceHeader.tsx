import { MessageSquare, Pin, PanelLeft, PanelRight } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/shared/ui/sheet";
import { AIModeSelector } from "./AIModeSelector";
import { ModelSelector } from "./ModelSelector";
import type { AiMode, Conversation } from "../types/workspace.types";

export function WorkspaceHeader({
  conversation, model, onModelChange, mode, onModeChange, leftOpen, rightOpen, onToggleLeft, onToggleRight, mobileLeft, mobileRight,
}: {
  conversation: Conversation; model: string; onModelChange: (m: string) => void;
  mode: AiMode; onModeChange: (m: AiMode) => void;
  leftOpen: boolean; rightOpen: boolean;
  onToggleLeft: () => void; onToggleRight: () => void;
  mobileLeft: React.ReactNode; mobileRight: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-1 border-b border-border px-2 sm:px-3 h-12 shrink-0 bg-background/70 backdrop-blur-sm">
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Show conversations" className="h-7 w-7 md:hidden"><MessageSquare className="h-3.5 w-3.5" /></Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-[300px]">{mobileLeft}</SheetContent>
      </Sheet>
      <Button variant="ghost" size="icon" className="h-7 w-7 hidden md:inline-flex" onClick={onToggleLeft} title={leftOpen ? "Hide chats" : "Show chats"}>
        <PanelLeft className="h-3.5 w-3.5" />
      </Button>

      <div className="mx-1 h-4 w-px bg-border" />

      <AIModeSelector mode={mode} onModeChange={onModeChange} />

      <span className="hidden sm:inline text-muted-foreground/40 text-[10px] mx-0.5">/</span>

      <div className="min-w-0 flex items-center gap-1.5 flex-1">
        <h2 className="truncate text-[13px] font-medium">{conversation.title}</h2>
        {conversation.pinned && <Pin className="h-3 w-3 text-muted-foreground shrink-0" />}
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <ModelSelector model={model} onModelChange={onModelChange} />

        <div className="mx-1 h-4 w-px bg-border" />
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Show context" className="h-7 w-7 lg:hidden"><PanelRight className="h-3.5 w-3.5" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="p-0 w-[340px]">{mobileRight}</SheetContent>
        </Sheet>
        <Button variant="ghost" size="icon" className="h-7 w-7 hidden lg:inline-flex" onClick={onToggleRight} title={rightOpen ? "Hide context" : "Show context"}>
          <PanelRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
