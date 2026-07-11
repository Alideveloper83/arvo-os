import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useTheme } from "@/components/theme-provider";
import {
  User, Bell, Palette, KeyRound, Plug, Cpu, Info, Wrench, Sun, Moon, Monitor, Check,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { usePersistedState } from "@/hooks/use-persisted-state";
import { auth } from "@/lib/mock-auth";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings — Arvo" }] }),
  component: SettingsPage,
});

const sections = [
  { id: "general", label: "General", icon: User },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "ai", label: "AI", icon: Cpu },
  { id: "builder", label: "Builder", icon: Wrench },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "keyboard", label: "Keyboard", icon: KeyRound },
  { id: "connections", label: "Connections", icon: Plug },
  { id: "about", label: "About", icon: Info },
] as const;

type SectionId = typeof sections[number]["id"];

function SettingsPage() {
  const [active, setActive] = usePersistedState<SectionId>("arvo:settings:tab", "general");

  return (
    <div>
      <PageHeader title="Settings" description="Tune Arvo to your workflow." />
      <div className="grid grid-cols-12">
        <aside className="col-span-12 md:col-span-3 lg:col-span-2 border-b md:border-b-0 md:border-r border-border p-3 md:sticky md:top-12 md:self-start">
          <div className="grid grid-cols-4 md:grid-cols-1 gap-0.5">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none ${
                  active === s.id ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                }`}
              >
                <s.icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{s.label}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="col-span-12 md:col-span-9 lg:col-span-10 p-4 sm:p-6 max-w-3xl">
          {active === "general" && <GeneralSection />}
          {active === "appearance" && <AppearanceSection />}
          {active === "ai" && <AISection />}
          {active === "builder" && <BuilderSection />}
          {active === "notifications" && <NotificationsSection />}
          {active === "keyboard" && <KeyboardSection />}
          {active === "connections" && <ConnectionsSection />}
          {active === "about" && <AboutSection />}
        </section>
      </div>
    </div>
  );
}

function SectionHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
    </div>
  );
}

function Row({ label, description, children }: { label: string; description: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-border/60 last:border-0">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-[11px] text-muted-foreground mt-0.5">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/* ---------------- General ---------------- */
function GeneralSection() {
  const user = auth.get();
  const [name, setName] = usePersistedState("arvo:settings:name", user?.name ?? "Alex Karpov");
  const [avatar, setAvatar] = usePersistedState<string | null>("arvo:settings:avatar", null);
  const [timezone, setTimezone] = usePersistedState("arvo:settings:tz", "America/New_York");
  const initials = name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();

  const onAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setAvatar(String(reader.result)); toast.success("Avatar updated"); };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <SectionHeader title="General" description="Your identity across Arvo." />
      <div className="flex items-center gap-4 flex-wrap">
        <Avatar className="h-16 w-16">
          {avatar && <AvatarImage src={avatar} alt={name} />}
          <AvatarFallback className="bg-primary/20 text-primary">{initials}</AvatarFallback>
        </Avatar>
        <div>
          <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-border text-xs cursor-pointer hover:bg-accent transition-colors">
            <input type="file" accept="image/*" className="hidden" onChange={onAvatar} />
            Upload avatar
          </label>
          {avatar && (
            <Button variant="ghost" size="sm" className="ml-2 h-8 text-xs text-muted-foreground" onClick={() => { setAvatar(null); toast("Avatar removed"); }}>
              Remove
            </Button>
          )}
          <p className="text-[11px] text-muted-foreground mt-1.5">JPG, PNG or GIF. Max 2MB.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs">Full name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} className="h-9" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Timezone</Label>
          <Select value={timezone} onValueChange={setTimezone}>
            <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["America/New_York","America/Los_Angeles","Europe/London","Europe/Berlin","Asia/Tokyo","Australia/Sydney"].map(tz => (
                <SelectItem key={tz} value={tz}>{tz}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />
      <div className="flex justify-end">
        <Button size="sm" onClick={() => toast.success("Preferences saved")}>Save changes</Button>
      </div>
    </div>
  );
}

/* ---------------- Appearance ---------------- */
function AppearanceSection() {
  const { theme, toggle } = useTheme();
  const [mode, setMode] = usePersistedState<"dark" | "light" | "system">("arvo:settings:themeMode", "dark");
  const [reduceMotion, setReduceMotion] = usePersistedState("arvo:settings:reduceMotion", false);
  const [compact, setCompact] = usePersistedState("arvo:settings:compact", false);

  const applyMode = (m: "dark" | "light" | "system") => {
    setMode(m);
    const target = m === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : m;
    if (target !== theme) toggle();
    toast(`Theme: ${m}`);
  };

  const options: { id: "dark" | "light" | "system"; label: string; Icon: typeof Sun }[] = [
    { id: "dark", label: "Dark", Icon: Moon },
    { id: "light", label: "Light", Icon: Sun },
    { id: "system", label: "System", Icon: Monitor },
  ];

  return (
    <div className="space-y-1">
      <SectionHeader title="Appearance" description="Customize how Arvo looks and feels." />
      <div className="space-y-1.5 py-2.5 border-b border-border/60">
        <p className="text-sm font-medium">Theme</p>
        <p className="text-[11px] text-muted-foreground">Follow your OS, or pick a specific mode.</p>
        <div className="grid grid-cols-3 gap-2 mt-2 max-w-md">
          {options.map((o) => {
            const sel = mode === o.id;
            return (
              <button key={o.id} onClick={() => applyMode(o.id)}
                className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs transition-colors ${sel ? "border-primary/60 bg-primary/5 text-foreground" : "border-border hover:bg-accent/50"}`}>
                <o.Icon className="h-4 w-4" />
                {o.label}
                {sel && <Check className="h-3 w-3 text-primary" />}
              </button>
            );
          })}
        </div>
      </div>
      <Row label="Reduce motion" description="Minimize animations across the app.">
        <Switch checked={reduceMotion} onCheckedChange={setReduceMotion} />
      </Row>
      <Row label="Compact mode" description="Tighter spacing and smaller fonts.">
        <Switch checked={compact} onCheckedChange={setCompact} />
      </Row>
    </div>
  );
}

/* ---------------- AI ---------------- */
function AISection() {
  const [model, setModel] = usePersistedState("arvo:settings:defaultModel", "Claude Sonnet 4");
  const [mode, setMode] = usePersistedState("arvo:settings:defaultMode", "build");
  const [autoRoute, setAutoRoute] = usePersistedState("arvo:settings:autoRoute", true);
  const [memory, setMemory] = usePersistedState("arvo:settings:memory", true);

  return (
    <div className="space-y-1">
      <SectionHeader title="AI" description="Default agent behavior." />
      <Row label="Default model" description="Used for new chats unless overridden.">
        <Select value={model} onValueChange={setModel}>
          <SelectTrigger className="h-8 w-52 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {["Claude Sonnet 4","GPT-4o","Gemini 1.5 Pro","Llama 3.1 405B"].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
      </Row>
      <Row label="Default AI mode" description="Which mode new conversations open in.">
        <Select value={mode} onValueChange={setMode}>
          <SelectTrigger className="h-8 w-40 text-xs capitalize"><SelectValue /></SelectTrigger>
          <SelectContent>
            {["build","research","plan","design","debug","review","deploy","brainstorm"].map(m => (
              <SelectItem key={m} value={m} className="capitalize">{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Row>
      <Row label="Auto-route tasks" description="Let Arvo pick the best model per task.">
        <Switch checked={autoRoute} onCheckedChange={setAutoRoute} />
      </Row>
      <Row label="Long-term memory" description="Remember decisions across sessions.">
        <Switch checked={memory} onCheckedChange={setMemory} />
      </Row>
    </div>
  );
}

/* ---------------- Builder ---------------- */
function BuilderSection() {
  const [autoSave, setAutoSave] = usePersistedState("arvo:settings:builder:autoSave", true);
  const [concurrency, setConcurrency] = usePersistedState<number[]>("arvo:settings:builder:concurrency", [3]);
  const [pauseOnError, setPauseOnError] = usePersistedState("arvo:settings:builder:pauseOnError", true);

  return (
    <div className="space-y-1">
      <SectionHeader title="Builder" description="How agents work behind the scenes." />
      <Row label="Auto-save artifacts" description="Persist every generation.">
        <Switch checked={autoSave} onCheckedChange={setAutoSave} />
      </Row>
      <div className="py-3 border-b border-border/60">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-sm font-medium">Agent concurrency</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Max agents running in parallel.</p>
          </div>
          <span className="text-sm font-mono text-primary tabular-nums">{concurrency[0]}</span>
        </div>
        <Slider min={1} max={8} step={1} value={concurrency} onValueChange={setConcurrency} className="max-w-md" />
      </div>
      <Row label="Pause on error" description="Halt orchestration if an agent fails.">
        <Switch checked={pauseOnError} onCheckedChange={setPauseOnError} />
      </Row>
    </div>
  );
}

/* ---------------- Notifications ---------------- */
function NotificationsSection() {
  const defaults = { system: true, project: true, tasks: true, deploys: true, ai: true, digest: false };
  const [prefs, setPrefs] = usePersistedState("arvo:settings:notifications", defaults);

  const items: { key: keyof typeof defaults; label: string; desc: string }[] = [
    { key: "system", label: "System updates", desc: "Product news and downtime alerts." },
    { key: "project", label: "Project activity", desc: "Changes to your projects." },
    { key: "tasks", label: "Task reminders", desc: "Due dates and overdue tasks." },
    { key: "deploys", label: "Deployments", desc: "Build, preview, and production deploys." },
    { key: "ai", label: "Agent completions", desc: "When an AI workflow finishes." },
    { key: "digest", label: "Weekly digest", desc: "Summary every Monday morning." },
  ];

  return (
    <div className="space-y-1">
      <SectionHeader title="Notifications" description="Decide what interrupts your flow." />
      {items.map(i => (
        <Row key={i.key} label={i.label} description={i.desc}>
          <Switch checked={prefs[i.key]} onCheckedChange={(v) => setPrefs({ ...prefs, [i.key]: v })} />
        </Row>
      ))}
    </div>
  );
}

/* ---------------- Keyboard ---------------- */
const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: "⌘K", label: "Open command palette" },
  { keys: "⌘N", label: "New chat" },
  { keys: "⌘⇧P", label: "New project" },
  { keys: "G H", label: "Go to Home" },
  { keys: "G W", label: "Go to Workspace" },
  { keys: "G P", label: "Go to Projects" },
  { keys: "G B", label: "Go to Builder" },
  { keys: "⌘,", label: "Open Settings" },
  { keys: "Esc", label: "Close dialogs" },
];

function KeyboardSection() {
  const [enabled, setEnabled] = usePersistedState("arvo:settings:keyboard:enabled", true);
  return (
    <div className="space-y-3">
      <SectionHeader title="Keyboard" description="Move through Arvo without touching your mouse." />
      <Row label="Enable shortcuts" description="Global keybindings across the app.">
        <Switch checked={enabled} onCheckedChange={setEnabled} />
      </Row>
      <div className="rounded-xl border border-border bg-card divide-y divide-border">
        {SHORTCUTS.map(s => (
          <div key={s.keys} className="flex items-center justify-between px-4 py-2.5">
            <span className="text-xs">{s.label}</span>
            <kbd className="text-[10.5px] font-mono border border-border rounded px-2 py-0.5 bg-background">{s.keys}</kbd>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Connections ---------------- */
const CONN_DEFAULTS = { github: false, vercel: false, supabase: false, figma: false };

function ConnectionsSection() {
  const [conn, setConn] = usePersistedState("arvo:settings:connections", CONN_DEFAULTS);
  const items: { key: keyof typeof CONN_DEFAULTS; name: string; desc: string }[] = [
    { key: "github", name: "GitHub", desc: "Sync code and pull requests." },
    { key: "vercel", name: "Vercel", desc: "One-click deploys." },
    { key: "supabase", name: "Supabase", desc: "Managed Postgres and auth." },
    { key: "figma", name: "Figma", desc: "Import designs into the Builder." },
  ];
  const toggle = (k: keyof typeof CONN_DEFAULTS) => {
    setConn({ ...conn, [k]: !conn[k] });
    toast(conn[k] ? `Disconnected ${k}` : `Connected ${k}`);
  };
  return (
    <div className="space-y-3">
      <SectionHeader title="Connections" description="Wire Arvo into the rest of your stack." />
      <div className="space-y-2">
        {items.map(i => (
          <div key={i.key} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-8 w-8 shrink-0 rounded-md bg-muted grid place-items-center text-xs font-mono">{i.name[0]}</div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">{i.name}</p>
                  {conn[i.key] && <Badge variant="secondary" className="text-[10px]"><Check className="h-2.5 w-2.5 mr-0.5 text-success" />Connected</Badge>}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">{i.desc}</p>
              </div>
            </div>
            <Button variant={conn[i.key] ? "outline" : "default"} size="sm" className="h-7 text-xs shrink-0" onClick={() => toggle(i.key)}>
              {conn[i.key] ? "Disconnect" : "Connect"}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- About ---------------- */
function AboutSection() {
  const [openChangelog, setOpenChangelog] = useState(false);
  const [openLicenses, setOpenLicenses] = useState(false);
  return (
    <div className="space-y-3">
      <SectionHeader title="About" description="Arvo — Personal AI Operating System." />
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Arvo</p>
            <p className="text-[11px] text-muted-foreground">Version 1.0.0 · Build {new Date().getFullYear()}.07</p>
          </div>
          <Badge variant="secondary" className="text-[10px]">Alpha</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setOpenChangelog(v => !v)}>
            {openChangelog ? "Hide changelog" : "View changelog"}
          </Button>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setOpenLicenses(v => !v)}>
            {openLicenses ? "Hide licenses" : "View licenses"}
          </Button>
        </div>
        {openChangelog && (
          <div className="mt-2 rounded-md bg-muted/40 border border-border p-3 text-[11.5px] leading-relaxed">
            <p className="font-medium">v1.0.0 — Alpha</p>
            <ul className="mt-1 list-disc pl-4 text-muted-foreground space-y-0.5">
              <li>Command Palette v2</li>
              <li>Builder workspace</li>
              <li>Right-click context menus</li>
              <li>Full settings persistence</li>
            </ul>
          </div>
        )}
        {openLicenses && (
          <div className="mt-2 rounded-md bg-muted/40 border border-border p-3 text-[11px] font-mono text-muted-foreground leading-relaxed">
            React · TanStack Router · Tailwind · shadcn/ui · lucide · sonner · cmdk — MIT
          </div>
        )}
      </div>
    </div>
  );
}
