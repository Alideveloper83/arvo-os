import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Home, MessageSquare, FolderKanban, Settings as SettingsIcon, Search, Sun, Moon, Plus, Bell, User,
  LogOut, HelpCircle, ChevronDown, GitBranch, CheckSquare, Bot, Trash2,
  Upload, Pin, Edit3, Archive, MoreHorizontal, Hammer, Sparkles, AlertCircle, AlertTriangle, CheckCircle2, Info,
  RefreshCw, Command as CommandIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
  SidebarHeader, SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { XosLogo } from "@/components/xos-logo";
import { useTheme } from "@/components/theme-provider";
import { CommandPalette } from "@/components/command-palette";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut, ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { initialNotifications, initialProjects, initialConversations, type NotificationSeverity } from "@/lib/mock-data";
import { toast } from "sonner";
import { auth } from "@/lib/mock-auth";
import { ScrollArea } from "@/components/ui/scroll-area";

const nav = [
  { title: "Home", url: "/home" as const, icon: Home, disabled: false, badge: null as string | null },
  { title: "AI Workspace", url: "/workspace" as const, icon: MessageSquare, disabled: false, badge: null },
  { title: "Projects", url: "/projects" as const, icon: FolderKanban, disabled: false, badge: null },
  { title: "Builder", url: "/builder" as const, icon: Hammer, disabled: true, badge: "Coming Soon" },
];

function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const navigate = useNavigate();

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="px-3 pt-3 pb-2">
        {!collapsed ? (
          <div className="flex items-center justify-between">
            <XosLogo />
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-mono">v1.0</Badge>
          </div>
        ) : (
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-primary/40">
            <span className="text-[11px] font-bold text-primary-foreground">A</span>
          </div>
        )}
      </SidebarHeader>

      <SidebarContent className="px-2">
        {/* New dropdown */}
        <div className="px-1 pb-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="h-8 w-full gap-1.5 justify-between text-xs">
                <span className="flex items-center gap-1.5"><Plus className="h-3.5 w-3.5" /> {!collapsed && "New"}</span>
                {!collapsed && <ChevronDown className="h-3 w-3 opacity-70" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Create</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => { toast.success("Project created"); navigate({ to: "/projects" }); }}>
                <FolderKanban className="mr-2 h-4 w-4" /> <span className="text-xs">New project</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => toast.success("Workspace created")}>
                <Plus className="mr-2 h-4 w-4" /> <span className="text-xs">New workspace</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => toast("Upload dialog opening…")}>
                <Upload className="mr-2 h-4 w-4" /> <span className="text-xs">Upload document</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[10px] text-muted-foreground font-normal">
                More actions in <kbd className="font-mono">⌘K</kbd>
              </DropdownMenuLabel>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>


        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((item) => {
                const active = !item.disabled && (pathname === item.url || pathname.startsWith(item.url + "/"));
                if (item.disabled) {
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        tooltip={`${item.title} — coming soon`}
                        className="gap-2.5 cursor-default text-foreground/70 hover:text-foreground"
                        onClick={() => toast("Builder is coming soon ✨")}
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                        {item.badge && !collapsed && (
                          <span className="ml-auto inline-flex items-center gap-1 rounded-md border border-primary/30 bg-gradient-to-r from-primary/20 via-primary/10 to-transparent px-1.5 py-0.5 text-[9px] font-semibold text-primary tracking-wider uppercase shadow-[0_0_0_1px_theme(colors.primary/0.1)]">
                            <span className="h-1 w-1 rounded-full bg-primary animate-pulse" />
                            {item.badge}
                          </span>
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                }
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                      <Link to={item.url} className="gap-2.5">
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {!collapsed && <ProjectGroups pathname={pathname} navigate={navigate} />}


        <div className="my-1 h-px bg-sidebar-border" />
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Settings" isActive={pathname === "/settings"}>
                  <Link to="/settings" className="gap-2.5">
                    <SettingsIcon className="h-4 w-4" />
                    <span>Settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        <ProfileMenu collapsed={collapsed} />
      </SidebarFooter>
    </Sidebar>
  );
}

function ProfileMenu({ collapsed }: { collapsed: boolean }) {
  const navigate = useNavigate();
  const user = auth.get();
  const name = user?.name || "Alex Karpov";
  const email = user?.email || "alex@arvo.dev";
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex w-full items-center gap-2.5 rounded-md p-1 hover:bg-sidebar-accent transition-colors">
          <Avatar className="h-7 w-7">
            <AvatarFallback className="text-[10px] bg-primary/20 text-primary">{initials}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-xs font-medium">{name}</p>
              <p className="truncate text-[10px] text-muted-foreground">{email}</p>
            </div>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuLabel className="text-xs">{name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate({ to: "/settings" })}>
          <User className="mr-2 h-4 w-4" /> Profile
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate({ to: "/settings" })}>
          <SettingsIcon className="mr-2 h-4 w-4" /> Settings
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => toast("Help center opening...")}>
          <HelpCircle className="mr-2 h-4 w-4" /> Help
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => { auth.clear(); toast.success("Logged out"); navigate({ to: "/login" }); }}
        >
          <LogOut className="mr-2 h-4 w-4" /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function BrandBadge() {
  return (
    <div className="flex items-center gap-2 px-1">
      <div className="grid h-5 w-5 place-items-center rounded-md bg-gradient-to-br from-primary to-primary/50">
        <span className="text-[10px] font-bold text-primary-foreground">A</span>
      </div>
      <span className="text-xs font-semibold tracking-tight hidden sm:inline">Arvo</span>
      <Badge variant="secondary" className="h-4 px-1 text-[9px] font-mono hidden sm:inline-flex">OS</Badge>
    </div>
  );
}

const severityStyles: Record<NotificationSeverity, { dot: string; text: string; bg: string; Icon: typeof Bell }> = {
  critical: { dot: "bg-destructive", text: "text-destructive", bg: "bg-destructive/10", Icon: AlertCircle },
  important: { dot: "bg-warning", text: "text-warning", bg: "bg-warning/10", Icon: AlertTriangle },
  info: { dot: "bg-primary", text: "text-primary", bg: "bg-primary/10", Icon: Info },
  success: { dot: "bg-success", text: "text-success", bg: "bg-success/10", Icon: CheckCircle2 },
};

function ProjectGroups({
  pathname, navigate,
}: { pathname: string; navigate: ReturnType<typeof useNavigate> }) {
  const pinned = initialProjects.filter((p) => p.pinned && !p.archived);
  const recent = initialProjects.filter((p) => !p.pinned && !p.archived);
  const archived = initialProjects.filter((p) => p.archived);

  const renderItem = (p: typeof initialProjects[number]) => {
    const active = pathname === `/projects/${p.id}`;
    return (
      <SidebarMenuItem key={p.id} className="group/proj relative">
        <SidebarMenuButton asChild tooltip={p.name} isActive={active}>
          <Link to="/projects/$id" params={{ id: p.id }} className="gap-2.5 pr-7">
            <span className="text-xs">{p.icon}</span>
            <span className="truncate">{p.name}</span>
          </Link>
        </SidebarMenuButton>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              onClick={(e) => e.stopPropagation()}
              className="absolute right-1 top-1/2 -translate-y-1/2 grid h-5 w-5 place-items-center rounded opacity-0 group-hover/proj:opacity-100 hover:bg-sidebar-accent"
              aria-label={`${p.name} actions`}
            >
              <MoreHorizontal className="h-3 w-3" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem onClick={() => navigate({ to: "/projects/$id", params: { id: p.id } })}>
              <FolderKanban className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Open</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => toast(p.pinned ? `Unpinned ${p.name}` : `Pinned ${p.name}`)}>
              <Pin className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">{p.pinned ? "Unpin" : "Pin"}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => toast(`Rename ${p.name}`)}>
              <Edit3 className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Rename</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => toast(`Archived ${p.name}`)}>
              <Archive className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Archive</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => toast.error(`Deleted ${p.name}`)}>
              <Trash2 className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Delete</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  };

  return (
    <>
      <div className="my-1 h-px bg-sidebar-border" />
      {pinned.length > 0 && (
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1">
            <Pin className="h-2.5 w-2.5" /> Pinned
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{pinned.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      )}
      {recent.length > 0 && (
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/70">
            Recent
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{recent.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      )}
      {archived.length > 0 && (
        <Collapsible>
          <SidebarGroup>
            <CollapsibleTrigger className="w-full text-left">
              <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1 cursor-pointer hover:text-muted-foreground">
                <Archive className="h-2.5 w-2.5" /> Archived
                <span className="ml-1 font-mono">({archived.length})</span>
                <ChevronDown className="ml-auto h-3 w-3" />
              </SidebarGroupLabel>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>{archived.map(renderItem)}</SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>
      )}
    </>
  );
}

function NotificationBell() {
  const [items, setItems] = useState(initialNotifications);
  const [filter, setFilter] = useState<"all" | "unread" | "project" | "deploy" | "task" | "ai" | "system">("all");
  const unread = items.filter((i) => !i.read).length;
  const shown = useMemo(() => {
    if (filter === "all") return items;
    if (filter === "unread") return items.filter((i) => !i.read);
    return items.filter((i) => i.kind === filter);
  }, [items, filter]);


  const tabs: { id: typeof filter; label: string }[] = [
    { id: "all", label: "All" }, { id: "unread", label: `Unread${unread ? ` · ${unread}` : ""}` },
    { id: "project", label: "Projects" }, { id: "deploy", label: "Deploys" },
    { id: "task", label: "Tasks" }, { id: "ai", label: "AI" }, { id: "system", label: "System" },
  ];

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-8 w-8" aria-label="Notifications">
          <Bell className="h-3.5 w-3.5" />
          {unread > 0 && <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-primary" />}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="px-5 pt-4 pb-3 pr-14 border-b border-border space-y-3">
          <div className="flex items-center gap-2">
            <SheetTitle className="text-sm">Notifications</SheetTitle>
            {unread > 0 && (
              <span className="grid h-4 min-w-4 place-items-center rounded-full bg-primary/15 px-1 text-[10px] font-mono text-primary tabular-nums">
                {unread}
              </span>
            )}
          </div>
          <div className="flex gap-1 overflow-x-auto -mx-1 px-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={`shrink-0 text-[11px] px-2 py-1 rounded transition-colors ${filter === t.id ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </SheetHeader>
        <ScrollArea className="flex-1">
          {shown.length === 0 ? (
            <div className="p-10 text-center">
              <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-muted mb-3">
                <Bell className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="text-xs font-medium">You're all caught up</p>
              <p className="text-[11px] text-muted-foreground mt-1">New notifications will appear here.</p>
            </div>
          ) : (
            <div>
              {(["today", "yesterday", "earlier"] as const).map((bucket) => {
                const group = shown.filter((n) => (n.bucket ?? "today") === bucket);
                if (group.length === 0) return null;
                const label = bucket === "today" ? "Today" : bucket === "yesterday" ? "Yesterday" : "Earlier";
                return (
                  <div key={bucket}>
                    <div className="sticky top-0 z-10 flex items-center gap-2 bg-background/95 backdrop-blur-sm px-5 py-1.5 border-b border-border/60">
                      <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">{label}</span>
                      <span className="text-[10px] font-mono text-muted-foreground/60 tabular-nums">{group.length}</span>
                    </div>
                    <div className="divide-y divide-border/60">
                      {group.map((n) => {
                        const sev = severityStyles[n.severity];
                        const SevIcon = sev.Icon;
                        return (
                          <div key={n.id} className={`group relative flex gap-3 px-5 py-3 hover:bg-accent/30 transition-colors ${!n.read ? "bg-primary/[0.04]" : ""}`}>
                            <span className={`absolute left-0 top-0 bottom-0 w-0.5 ${!n.read ? sev.dot : "bg-transparent"}`} aria-hidden />
                            {n.actor ? (
                              <Avatar className="h-8 w-8 shrink-0 mt-0.5">
                                <AvatarFallback className="text-[10px] bg-muted">{n.actor.initials}</AvatarFallback>
                              </Avatar>
                            ) : (
                              <div className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${sev.bg}`}>
                                <SevIcon className={`h-3.5 w-3.5 ${sev.text}`} />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-3">
                                <p className={`truncate text-xs leading-tight ${!n.read ? "font-semibold text-foreground" : "font-medium text-foreground/90"}`}>{n.title}</p>
                                <span className="text-[10px] text-muted-foreground font-mono shrink-0 tabular-nums mt-0.5">{n.time}</span>
                              </div>
                              <p className="mt-1 text-[11px] text-muted-foreground leading-snug line-clamp-2">{n.description}</p>
                              <div className="mt-1.5 flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                {!n.read && (
                                  <button onClick={() => setItems(items.map(i => i.id === n.id ? { ...i, read: true } : i))} className="text-[10.5px] text-primary hover:underline">Mark read</button>
                                )}
                                <button onClick={() => setItems(items.filter(i => i.id !== n.id))} className="text-[10.5px] text-muted-foreground hover:text-destructive">Remove</button>
                              </div>
                            </div>
                            {!n.read && <span className="absolute right-4 top-4 h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

          )}
        </ScrollArea>
        <div className="border-t border-border px-3 py-2 flex items-center justify-between gap-2 shrink-0">
          <Button size="sm" variant="ghost" className="h-7 text-[11px] px-2" onClick={() => setItems(items.map(i => ({ ...i, read: true })))} disabled={!unread}>Mark all read</Button>
          <Button size="sm" variant="ghost" className="h-7 text-[11px] px-2 text-destructive hover:text-destructive" onClick={() => { setItems([]); toast("Cleared all"); }} disabled={!items.length}>Clear all</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}


function GlobalSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    if (!q.trim()) return [];
    const term = q.toLowerCase();
    const r: { kind: string; label: string; path: string }[] = [];
    initialProjects.forEach((p) => {
      if (p.name.toLowerCase().includes(term)) r.push({ kind: "Project", label: p.name, path: "/projects" });
    });
    initialConversations.forEach((c) => {
      if (c.title.toLowerCase().includes(term)) r.push({ kind: "Chat", label: c.title, path: "/workspace" });
    });
    ["Settings", "Notifications", "Profile"].forEach((s) => {
      if (s.toLowerCase().includes(term)) r.push({ kind: "Page", label: s, path: "/settings" });
    });
    return r.slice(0, 8);
  }, [q]);

  const navigate = useNavigate();

  return (
    <Popover open={open && q.length > 0} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search or jump to..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            className="h-8 w-full border-border/60 bg-muted/40 pl-8 pr-14 text-xs"
          />
          <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ⌘K
          </kbd>
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-[380px] p-1" align="start">
        {results.length === 0 ? (
          <div className="p-4 text-center text-xs text-muted-foreground">No results for "{q}"</div>
        ) : (
          <div className="space-y-0.5">
            {results.map((r, i) => (
              <button
                key={i}
                onClick={() => { navigate({ to: r.path }); setOpen(false); setQ(""); }}
                className="flex w-full items-center justify-between rounded px-2 py-2 text-left hover:bg-accent"
              >
                <span className="text-xs">{r.label}</span>
                <Badge variant="secondary" className="text-[10px] h-4 px-1.5">{r.kind}</Badge>
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function TopBar() {
  const { theme, toggle } = useTheme();
  return (
    <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-border bg-background/80 px-3 backdrop-blur-md">
      <SidebarTrigger className="-ml-1" />
      <BrandBadge />
      <div className="hidden sm:flex flex-1 max-w-md items-center">
        <GlobalSearch />
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggle} aria-label="Toggle theme">
          {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </Button>
        <NotificationBell />
        <Avatar className="h-7 w-7 ml-1">
          <AvatarFallback className="text-[10px] bg-primary/20 text-primary">AK</AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}

function AppContextMenu({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const openPalette = () => {
    // dispatch synthetic ⌘K
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
  };
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <main className="flex-1 min-w-0">{children}</main>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <ContextMenuItem onSelect={() => { toast.success("Project created"); navigate({ to: "/projects" }); }}>
          <FolderKanban className="mr-2 h-3.5 w-3.5" /> New project
          <ContextMenuShortcut>⌘⇧P</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => { toast.success("New chat"); navigate({ to: "/workspace" }); }}>
          <MessageSquare className="mr-2 h-3.5 w-3.5" /> New chat
          <ContextMenuShortcut>⌘N</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={openPalette}>
          <CommandIcon className="mr-2 h-3.5 w-3.5" /> Command palette
          <ContextMenuShortcut>⌘K</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onSelect={openPalette}>
          <Search className="mr-2 h-3.5 w-3.5" /> Search everything
          <ContextMenuShortcut>⌘K</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => { toast("Refreshed"); }}>
          <RefreshCw className="mr-2 h-3.5 w-3.5" /> Refresh workspace
          <ContextMenuShortcut>⌘R</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={() => navigate({ to: "/settings" })}>
          <SettingsIcon className="mr-2 h-3.5 w-3.5" /> Settings
          <ContextMenuShortcut>⌘,</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex flex-1 flex-col min-w-0">
          <TopBar />
          <AppContextMenu>{children}</AppContextMenu>
        </div>
        <CommandPalette />
      </div>
    </SidebarProvider>
  );
}

export function PageHeader({
  title, description, actions,
}: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border-b border-border px-6 py-5 sm:flex sm:flex-wrap sm:justify-between">
      <div className="min-w-0">
        <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
