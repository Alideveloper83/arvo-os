import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator,
} from "@/components/ui/command";
import { Home, MessageSquare, FolderKanban, Settings, Plus, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (path: string) => {
    setOpen(false);
    navigate({ to: path });
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Actions">
          <CommandItem onSelect={() => { setOpen(false); toast.success("New project created"); }}>
            <Plus className="mr-2 h-4 w-4" /> New Project
          </CommandItem>
          <CommandItem onSelect={() => go("/workspace")}>
            <MessageSquare className="mr-2 h-4 w-4" /> New Chat
          </CommandItem>
          <CommandItem onSelect={() => { setOpen(false); toast("Search focused"); }}>
            <Search className="mr-2 h-4 w-4" /> Search Everything
          </CommandItem>
          <CommandItem onSelect={() => { setOpen(false); toast("Running agent..."); }}>
            <Sparkles className="mr-2 h-4 w-4" /> Run AI Agent
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Navigate">
          <CommandItem onSelect={() => go("/home")}><Home className="mr-2 h-4 w-4" /> Go Home</CommandItem>
          <CommandItem onSelect={() => go("/workspace")}><MessageSquare className="mr-2 h-4 w-4" /> Go Workspace</CommandItem>
          <CommandItem onSelect={() => go("/projects")}><FolderKanban className="mr-2 h-4 w-4" /> Projects</CommandItem>
          <CommandItem onSelect={() => go("/settings")}><Settings className="mr-2 h-4 w-4" /> Settings</CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
