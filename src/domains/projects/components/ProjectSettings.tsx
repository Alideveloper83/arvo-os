import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import { toast } from "sonner";
import type { Project } from "../types/project.types";

export function ProjectSettings({ project }: { project: Project }) {
  return (
    <div className="space-y-5 max-w-2xl">
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div>
          <h3 className="text-sm font-medium">Project settings</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">Edit metadata and preferences.</p>
        </div>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs">Name</label>
            <Input defaultValue={project.name} className="h-9" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs">Description</label>
            <Input defaultValue={project.description} className="h-9" />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-border pt-4">
          <div>
            <p className="text-xs font-medium">AI agents enabled</p>
            <p className="text-[11px] text-muted-foreground">Let agents work on this project autonomously.</p>
          </div>
          <Switch defaultChecked={project.aiActive} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm">Cancel</Button>
          <Button size="sm" onClick={() => toast.success("Saved")}>Save changes</Button>
        </div>
      </div>

      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
        <h3 className="text-sm font-medium text-destructive">Danger zone</h3>
        <p className="text-[11px] text-muted-foreground mt-1">Archive or delete this project. Cannot be undone.</p>
        <div className="mt-3 flex gap-2">
          <Button variant="outline" size="sm">Archive</Button>
          <Button variant="destructive" size="sm" onClick={() => toast.error("Project deleted")}>Delete project</Button>
        </div>
      </div>
    </div>
  );
}
