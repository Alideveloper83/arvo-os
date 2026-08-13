import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageHeader } from "@/shared/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { auth } from "@/infrastructure/auth";
import { toast } from "sonner";
import { LogOut, Settings as SettingsIcon, Sparkles, FolderKanban, Hammer, MessageSquare, Camera } from "lucide-react";
import { initialProjects } from "@/domains/projects";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";

export const Route = createFileRoute("/_app/profile")({
  head: () => ({ meta: [{ title: "Profile — Arvo" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const user = auth.get();
  const [name] = usePersistedState("arvo:settings:name", user?.name ?? "Alex Karpov");
  const [avatar, setAvatar] = usePersistedState<string | null>("arvo:settings:avatar", null);
  const email = user?.email || "alex@arvo.dev";
  const initials = name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
  const navigate = useNavigate();

  const onAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setAvatar(String(reader.result)); toast.success("Avatar updated"); };
    reader.readAsDataURL(file);
  };

  const activePins = initialProjects.filter(p => p.pinned && !p.archived);

  const stats = [
    { label: "Projects", value: initialProjects.length, Icon: FolderKanban },
    { label: "Builds", value: 12, Icon: Hammer },
    { label: "Chats", value: 48, Icon: MessageSquare },
    { label: "AI actions", value: 341, Icon: Sparkles },
  ];

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Profile"
        description="Your Arvo operator identity."
        actions={
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" asChild>
              <Link to="/settings"><SettingsIcon className="h-3.5 w-3.5" /> Preferences</Link>
            </Button>
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-destructive hover:text-destructive"
              onClick={() => { auth.clear(); toast.success("Signed out"); navigate({ to: "/login" }); }}>
              <LogOut className="h-3.5 w-3.5" /> Log out
            </Button>
          </div>
        }
      />
      <div className="mx-auto w-full max-w-[1000px] p-4 sm:p-6 space-y-6">
        <section className="rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/[0.05] p-5 sm:p-6">
          <div className="flex items-center gap-4 flex-wrap">
            <label className="relative group cursor-pointer">
              <Avatar className="h-16 w-16 sm:h-20 sm:w-20 ring-2 ring-primary/20">
                {avatar && <AvatarImage src={avatar} alt={name} />}
                <AvatarFallback className="text-lg bg-primary/20 text-primary">{initials}</AvatarFallback>
              </Avatar>
              <span className="absolute inset-0 rounded-full grid place-items-center bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-4 w-4" />
              </span>
              <input type="file" accept="image/*" className="hidden" onChange={onAvatar} aria-label="Upload avatar" />
            </label>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold truncate">{name}</h2>
              <p className="text-xs text-muted-foreground truncate">{email}</p>
              <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                <Badge variant="secondary" className="text-[10px]">Founder</Badge>
                <Badge variant="outline" className="text-[10px]">Arvo v1.0</Badge>
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {stats.map(s => (
            <div key={s.label} className="rounded-lg border border-border bg-card px-3 py-3">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                <s.Icon className="h-3 w-3" /> {s.label}
              </div>
              <p className="mt-1 text-xl font-semibold tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>

        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h3 className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-3">Pinned</h3>
          {activePins.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {activePins.map(p => (
                <Link key={p.id} to="/projects/$id" params={{ id: p.id }}
                  className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/40 p-3 hover:border-foreground/20 transition-colors min-w-0">
                  <span className="text-lg shrink-0">{p.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{p.currentTask}</p>
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0">{p.stage}</Badge>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground py-4 text-center">No pinned projects yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
