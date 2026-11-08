import { MessageSquare, Pin, PanelLeft, PanelRight } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/shared/ui/sheet";
import type { Conversation } from "../types/workspace.types";

export function WorkspaceHeader({
  conversation, leftOpen, rightOpen, onToggleLeft, onToggleRight, mobileLeft, mobileRight,
}: {
  conversation: Conversation;
  leftOpen: boolean; rightOpen: boolean;
  onToggleLeft: () => void; onToggleRight: () => void;
  mobileLeft: React.ReactNode; mobileRight: React.ReactNode;
}) {
  return (
    <div
      data-slot="workspace-header"
      className="flex items-center gap-1 border-b border-border px-2 sm:px-3 h-12 shrink-0 bg-background/70 backdrop-blur-sm"
    >
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Show conversations" className="h-7 w-7 md:hidden"><MessageSquare className="h-3.5 w-3.5" /></Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-[300px]">{mobileLeft}</SheetContent>
      </Sheet>
      {/* A toggle, so the state is a pressed flag rather than a name that swaps
          between "Show" and "Hide": the accessible name stays stable and says which
          region the button owns, and screen readers hear open/closed from ARIA. */}
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 hidden md:inline-flex"
        onClick={onToggleLeft}
        aria-label="Chats rail"
        aria-pressed={leftOpen}
        title={leftOpen ? "Hide chats" : "Show chats"}
      >
        <PanelLeft className="h-3.5 w-3.5" />
      </Button>

      <div className="mx-1 h-4 w-px bg-border" />

      {/* A label, not a control: what runs here is fixed local text, and there is
          no model or mode to choose. The thread and composer say the same. */}
      <span
        data-slot="demo-badge"
        title="Replies are generated in this browser from canned text. No model is connected."
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-muted/60 px-2 py-1 text-[10px] font-medium text-muted-foreground"
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
        <span className="hidden sm:inline">Demo replies · local canned text</span>
        <span className="sm:hidden">Demo replies</span>
      </span>

      <div className="min-w-0 flex items-center gap-1.5 flex-1">
        <h2 className="truncate text-[13px] font-medium">{conversation.title}</h2>
        {conversation.pinned && <Pin className="h-3 w-3 text-muted-foreground shrink-0" />}
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <div className="mx-1 h-4 w-px bg-border" />
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Show context" className="h-7 w-7 lg:hidden"><PanelRight className="h-3.5 w-3.5" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="p-0 w-[340px]">{mobileRight}</SheetContent>
        </Sheet>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 hidden lg:inline-flex"
          onClick={onToggleRight}
          aria-label="Context rail"
          aria-pressed={rightOpen}
          title={rightOpen ? "Hide context" : "Show context"}
        >
          <PanelRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
