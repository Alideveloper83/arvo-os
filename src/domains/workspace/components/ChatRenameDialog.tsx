import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/shared/ui/dialog";

/** Rename a conversation. Replaces the old native prompt, which no browser guarantees. */
export function ChatRenameDialog({
  chat, open, onOpenChange, onSave,
}: {
  chat: { id: string; title: string } | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (id: string, title: string) => boolean;
}) {
  const [title, setTitle] = useState(chat?.title ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTitle(chat?.title ?? "");
      setError(null);
    }
  }, [open, chat?.title]);

  const save = () => {
    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setError("Name must be at least 2 characters");
      return;
    }
    if (chat && onSave(chat.id, trimmed)) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base">Rename chat</DialogTitle>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="chat-name" className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
            Chat name
          </Label>
          <Input
            id="chat-name"
            value={title}
            onChange={(e) => { setTitle(e.target.value); if (error) setError(null); }}
            className="h-9"
            autoFocus
            onKeyDown={(e) => { if (e.key === "Enter") save(); }}
          />
          {error && <p className="text-[11px] text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" onClick={save}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
