import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/shared/ui/dialog";
import { PROJECT_ICONS } from "../data/project-icons";
import { updateProject, writeFailureMessage } from "../state/project-store";
import type { Project } from "../types/project.types";

/** Rename / change-icon dialog backed by the authoritative registry. */
export function ProjectEditDialog({
  project, open, onOpenChange,
}: { project: Project; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [name, setName] = useState(project.name);
  const [icon, setIcon] = useState(project.icon);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setName(project.name);
      setIcon(project.icon);
      setError(null);
      setBusy(false);
    }
  }, [open, project.name, project.icon]);

  const save = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Name must be at least 2 characters");
      return;
    }
    const changed = trimmed !== project.name || icon !== project.icon;
    setBusy(true);
    const result = await updateProject(project.id, {
      name: trimmed,
      icon,
      ...(changed ? { updatedAt: "just now" } : {}),
    });
    setBusy(false);
    if (result.ok) {
      toast.success(trimmed === project.name ? `Updated ${project.name}` : `Renamed to "${trimmed}"`);
      onOpenChange(false);
    } else {
      toast.error(writeFailureMessage(result.reason));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base">Edit project</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`edit-name-${project.id}`} className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
              Project name
            </Label>
            <Input
              id={`edit-name-${project.id}`}
              value={name}
              onChange={(e) => { setName(e.target.value); if (error) setError(null); }}
              className="h-9"
              autoFocus
              onKeyDown={(e) => { if (e.key === "Enter") save(); }}
            />
            {error && <p className="text-[11px] text-destructive">{error}</p>}
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Icon</Label>
            <div className="flex flex-wrap gap-1">
              {PROJECT_ICONS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIcon(i)}
                  aria-label={`Icon ${i}`}
                  className={`h-8 w-8 grid place-items-center rounded-md text-base transition-all ${
                    icon === i ? "bg-primary/15 ring-1 ring-primary" : "bg-muted hover:bg-accent"
                  }`}
                >{i}</button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" disabled={busy} onClick={save}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
