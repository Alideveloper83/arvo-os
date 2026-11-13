import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import { Label } from "@/shared/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/shared/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { PROJECT_ICONS } from "../data/project-icons";
import { removeProject, setArchived, updateProject, writeFailureMessage } from "../state/project-store";
import { deleteImpactText } from "../hooks/useProjectActions";
import type { ProjectRecord } from "../state/project-registry";
import type { ProjectVisibility } from "../types/project.types";

const categories = ["product", "research", "content", "personal"];
const visibilities: { value: ProjectVisibility; label: string }[] = [
  { value: "private", label: "Private" },
  { value: "workspace", label: "Workspace" },
  { value: "public", label: "Public" },
];

/** Real project configuration — every control writes to the registry. */
export function ProjectSettings({ project, chatCount }: { project: ProjectRecord; chatCount: number }) {
  const navigate = useNavigate();
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [icon, setIcon] = useState(project.icon);
  const [category, setCategory] = useState(project.category ?? "product");
  const [visibility, setVisibility] = useState<ProjectVisibility>(project.visibility ?? "private");
  const [aiActive, setAiActive] = useState(project.aiActive);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setName(project.name);
    setDescription(project.description);
    setIcon(project.icon);
    setCategory(project.category ?? "product");
    setVisibility(project.visibility ?? "private");
    setAiActive(project.aiActive);
    setError(null);
  }, [project]);

  const dirty =
    name !== project.name ||
    description !== project.description ||
    icon !== project.icon ||
    category !== (project.category ?? "product") ||
    visibility !== (project.visibility ?? "private") ||
    aiActive !== project.aiActive;

  const save = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Name must be at least 2 characters");
      return;
    }
    const changed = trimmed !== project.name || description !== project.description || icon !== project.icon;
    setBusy(true);
    const result = await updateProject(project.id, {
      name: trimmed,
      description: description.trim() || project.description,
      icon,
      category,
      visibility,
      aiActive,
      ...(changed ? { updatedAt: "just now" } : {}),
    });
    setBusy(false);
    if (result.ok) toast.success("Project updated");
    else toast.error(writeFailureMessage(result.reason));
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div>
          <h3 className="text-sm font-medium">Project settings</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">Edit metadata and preferences.</p>
        </div>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="ps-name" className="text-xs">Name</Label>
            <Input id="ps-name" value={name} onChange={(e) => { setName(e.target.value); if (error) setError(null); }} className="h-9" />
            {error && <p className="text-[11px] text-destructive">{error}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ps-desc" className="text-xs">Description</Label>
            <Input id="ps-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="h-9" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Icon</Label>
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
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c} className="text-xs capitalize">{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Visibility</Label>
              <Select value={visibility} onValueChange={(v) => setVisibility(v as ProjectVisibility)}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {visibilities.map((v) => (
                    <SelectItem key={v.value} value={v.value} className="text-xs">{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-border pt-4">
          <div>
            <p className="text-xs font-medium">AI agents enabled</p>
            <p className="text-[11px] text-muted-foreground">Let agents work on this project autonomously.</p>
          </div>
          <Switch checked={aiActive} onCheckedChange={setAiActive} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" disabled={!dirty} onClick={() => {
            setName(project.name);
            setDescription(project.description);
            setIcon(project.icon);
            setCategory(project.category ?? "product");
            setVisibility(project.visibility ?? "private");
            setAiActive(project.aiActive);
            setError(null);
          }}>Cancel</Button>
          <Button size="sm" disabled={!dirty || busy} onClick={save}>Save changes</Button>
        </div>
      </div>

      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
        <h3 className="text-sm font-medium text-destructive">Danger zone</h3>
        <p className="text-[11px] text-muted-foreground mt-1">Archive keeps the project and its data; deletion cannot be undone.</p>
        <div className="mt-3 flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              const next = !project.archived;
              const result = await setArchived(project.id, next);
              if (result.ok) toast.success(next ? `Archived ${project.name}` : `Restored ${project.name}`);
              else toast.error(writeFailureMessage(result.reason));
            }}
          >
            {project.archived ? "Unarchive" : "Archive"}
          </Button>
          <Button variant="destructive" size="sm" onClick={() => setConfirmDelete(true)}>Delete project</Button>
        </div>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {project.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the project from ArVO. Its name disappears from
              lists and search immediately and it will not come back on
              refresh. {deleteImpactText({
                tasks: project.tasks.length,
                documents: project.documents.length,
                memories: project.memories.length,
                agents: project.agents.length,
                chats: chatCount,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                const result = await removeProject(project.id);
                if (result.ok) {
                  toast.success(`Deleted ${project.name}`);
                  navigate({ to: "/projects" });
                } else {
                  toast.error(writeFailureMessage(result.reason));
                }
              }}
            >
              Delete project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
