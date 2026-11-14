import { useMemo, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Check, ChevronsUpDown, FolderPlus, Globe2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/shared/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useProjects } from "@/domains/projects";
import { newProjectDraft, saveProject, writeFailureMessage } from "@/domains/projects";

/**
 * Header project switcher — registry-driven, so it can never show a deleted
 * project. Pinned projects lead, then most-recently-opened; the list is capped
 * at 8 and gains a search field once more than 5 projects are active.
 */
const MAX_ITEMS = 8;

export function ProjectSwitcher() {
  const projects = useProjects();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const active = useMemo(
    () => projects.filter((project) => !project.archived),
    [projects],
  );
  const currentId = pathname.match(/^\/projects\/([^/]+)/)?.[1];
  const current = projects.find((project) => project.id === currentId);

  const ordered = useMemo(
    () => [...active].sort((a, b) =>
      Number(!!b.pinned) - Number(!!a.pinned) || (a.lastOpened < b.lastOpened ? 1 : -1)),
    [active],
  );
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle ? ordered.filter((p) => p.name.toLowerCase().includes(needle)) : ordered;
    return list.slice(0, MAX_ITEMS);
  }, [ordered, q]);

  const goTo = (id: string) => {
    setOpen(false);
    navigate({ to: "/projects/$id", params: { id } });
  };

  const createNew = async () => {
    setOpen(false);
    const draft = newProjectDraft({ name: "Untitled project" });
    const result = await saveProject(draft);
    if (result.ok) {
      toast.success(`Created ${draft.name}`);
      navigate({ to: "/projects/$id", params: { id: draft.id } });
    } else {
      toast.error(writeFailureMessage(result.reason));
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={(v) => { setOpen(v); if (!v) setQ(""); }}>
      <DropdownMenuTrigger asChild>
        <button
          className="inline-flex h-7 max-w-[150px] items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 text-xs text-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
          aria-label="Switch project"
        >
          <span className="shrink-0">{current?.icon ?? "🗂️"}</span>
          <span className="truncate font-medium">{current?.name ?? "Select project"}</span>
          <ChevronsUpDown className="h-3 w-3 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        {active.length > 5 && (
          <div className="px-1 pb-1 pt-1">
            <Input
              value={q} onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder="Search projects…" className="h-7 text-xs" autoFocus
            />
          </div>
        )}
        <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Projects</DropdownMenuLabel>
        {shown.length === 0 && (
          <p className="px-2 py-1.5 text-[11px] text-muted-foreground">No matching projects.</p>
        )}
        {shown.map((project) => (
          <DropdownMenuItem key={project.id} onSelect={() => goTo(project.id)} className="gap-2">
            <span className="w-4 text-center text-sm leading-none">{project.icon}</span>
            <span className="min-w-0 flex-1 truncate text-xs">{project.name}</span>
            {project.id === currentId && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => { setOpen(false); navigate({ to: "/workspace" }); }} className="gap-2">
          <Globe2 className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs">Global workspace</span>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={createNew} className="gap-2">
          <FolderPlus className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs">Create new project</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
