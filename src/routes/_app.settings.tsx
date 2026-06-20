import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/components/theme-provider";
import { User, Bell, Palette, KeyRound, CreditCard, Plug, Cpu, Shield, Eye, EyeOff, Check, Copy, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings — Arvo" }] }),
  component: SettingsPage,
});

const sections = [
  { id: "profile", label: "Profile", icon: User },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "ai", label: "AI Providers", icon: Cpu },
  { id: "api", label: "API Keys", icon: KeyRound },
  { id: "connected", label: "Connected Apps", icon: Plug },
  { id: "security", label: "Security", icon: Shield },
  { id: "billing", label: "Billing", icon: CreditCard },
];

function SettingsPage() {
  const [active, setActive] = useState("profile");
  const { theme, toggle } = useTheme();

  return (
    <div>
      <PageHeader title="Settings" description="Manage your workspace and preferences." />
      <div className="grid grid-cols-12">
        <aside className="col-span-12 md:col-span-3 lg:col-span-2 border-r border-border p-4 md:sticky md:top-12 md:self-start">
          <div className="space-y-0.5">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition-colors ${active === s.id ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"}`}
              >
                <s.icon className="h-3.5 w-3.5" />{s.label}
              </button>
            ))}
          </div>
        </aside>

        <section className="col-span-12 md:col-span-9 lg:col-span-10 p-4 sm:p-6 max-w-3xl">
          {active === "profile" && <ProfileSection />}
          {active === "appearance" && <AppearanceSection theme={theme} toggle={toggle} />}
          {active === "notifications" && <NotificationsSection />}
          {active === "ai" && <AIProvidersSection />}
          {active === "api" && <APIKeysSection />}
          {active === "connected" && <ConnectedAppsSection />}
          {active === "security" && <SecuritySection />}
          {active === "billing" && <BillingSection />}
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

function Field({ label, defaultValue, className = "" }: { label: string; defaultValue?: string; className?: string }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label className="text-xs">{label}</Label>
      <Input defaultValue={defaultValue} className="h-9" />
    </div>
  );
}

function Row({ label, description, children }: { label: string; description: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-[11px] text-muted-foreground mt-0.5">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function ProfileSection() {
  return (
    <div className="space-y-6">
      <SectionHeader title="Profile" description="Update your personal information." />
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16"><AvatarFallback className="bg-primary/20 text-primary">AK</AvatarFallback></Avatar>
        <div>
          <Button variant="outline" size="sm" className="h-8">Upload avatar</Button>
          <p className="text-[11px] text-muted-foreground mt-1.5">JPG, PNG or GIF. Max 2MB.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="First name" defaultValue="Alex" />
        <Field label="Last name" defaultValue="Karpov" />
        <Field label="Email" defaultValue="alex@arvo.dev" className="sm:col-span-2" />
        <Field label="Username" defaultValue="@alex" className="sm:col-span-2" />
      </div>
      <Separator />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm">Cancel</Button>
        <Button size="sm" onClick={() => toast.success("Profile saved")}>Save changes</Button>
      </div>
    </div>
  );
}

function AppearanceSection({ theme, toggle }: { theme: string; toggle: () => void }) {
  return (
    <div className="space-y-2">
      <SectionHeader title="Appearance" description="Customize how Arvo looks for you." />
      <Row label="Theme" description="Switch between light and dark.">
        <Button variant="outline" size="sm" className="h-8 capitalize" onClick={toggle}>{theme}</Button>
      </Row>
      <Row label="Accent color" description="Used across buttons and highlights.">
        <div className="flex gap-2">
          {["#7c5cff", "#10b981", "#f59e0b", "#ec4899", "#06b6d4"].map((c) => (
            <button key={c} onClick={() => toast(`Accent set to ${c}`)} className="h-6 w-6 rounded-full ring-2 ring-offset-2 ring-offset-background ring-border hover:ring-foreground transition" style={{ background: c }} />
          ))}
        </div>
      </Row>
      <Row label="Reduce motion" description="Minimize animations across the app."><Switch /></Row>
      <Row label="Compact mode" description="Tighter spacing and smaller fonts."><Switch /></Row>
    </div>
  );
}

function NotificationsSection() {
  return (
    <div className="space-y-2">
      <SectionHeader title="Notifications" description="Decide what you want to be notified about." />
      {[
        { l: "System updates", d: "Product news, security alerts, downtime." },
        { l: "Project activity", d: "Comments, mentions, and changes." },
        { l: "Task reminders", d: "Due dates and overdue tasks." },
        { l: "Deployments", d: "Build, preview, and production deploys." },
        { l: "Agent completions", d: "When an AI workflow finishes." },
        { l: "Weekly digest", d: "Summary every Monday morning." },
      ].map((n) => (
        <Row key={n.l} label={n.l} description={n.d}><Switch defaultChecked /></Row>
      ))}
    </div>
  );
}

const providers = [
  { id: "openai", name: "OpenAI", models: "GPT-4o, GPT-4.1, o1", connected: true },
  { id: "anthropic", name: "Anthropic", models: "Claude Sonnet 4, Opus 4", connected: true },
  { id: "google", name: "Google", models: "Gemini 2.5 Pro, Flash", connected: false },
  { id: "openrouter", name: "OpenRouter", models: "Unified access to 200+ models", connected: false },
  { id: "custom", name: "Custom Endpoint", models: "Bring your own OpenAI-compatible API", connected: false },
];

function AIProvidersSection() {
  const [items, setItems] = useState(providers);
  const [editing, setEditing] = useState<string | null>(null);
  const [keyDraft, setKeyDraft] = useState("");

  const save = (id: string) => {
    setItems(items.map((p) => p.id === id ? { ...p, connected: true } : p));
    setEditing(null);
    setKeyDraft("");
    toast.success("API key saved");
  };

  return (
    <div className="space-y-3">
      <SectionHeader title="AI Providers" description="Bring your own keys. Arvo never trains on your data." />
      {items.map((p) => (
        <div key={p.id} className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium">{p.name}</p>
                {p.connected && <Badge variant="secondary" className="text-[10px] gap-1"><Check className="h-2.5 w-2.5 text-success" /> Connected</Badge>}
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">{p.models}</p>
            </div>
            <Button
              variant={p.connected ? "outline" : "default"}
              size="sm"
              className="h-7 text-[11px] shrink-0"
              onClick={() => setEditing(editing === p.id ? null : p.id)}
            >
              {p.connected ? "Manage" : "Add key"}
            </Button>
          </div>
          {editing === p.id && (
            <div className="mt-3 pt-3 border-t border-border space-y-2">
              <Label className="text-[11px]">{p.id === "custom" ? "Endpoint URL" : "API Key"}</Label>
              <div className="flex gap-2">
                <Input
                  type={p.id === "custom" ? "url" : "password"}
                  placeholder={p.id === "custom" ? "https://api.example.com/v1" : "sk-…"}
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  className="h-8 text-xs font-mono"
                />
                <Button size="sm" className="h-8 text-xs" disabled={!keyDraft} onClick={() => save(p.id)}>Save</Button>
                {p.connected && (
                  <Button size="sm" variant="ghost" className="h-8 text-xs text-destructive" onClick={() => { setItems(items.map((x) => x.id === p.id ? { ...x, connected: false } : x)); setEditing(null); toast("Disconnected"); }}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground">Stored locally for this demo. In production, keys are encrypted at rest.</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function APIKeysSection() {
  const [visible, setVisible] = useState(false);
  const key = "arvo_live_4f87••••••••••••••••••••4a7c";
  return (
    <div className="space-y-5">
      <SectionHeader title="API Keys" description="Use these to authenticate with the Arvo API." />
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Production</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Created Jun 12, 2026 · Last used 2h ago</p>
          </div>
          <Badge variant="secondary" className="text-[10px]">Active</Badge>
        </div>
        <div className="mt-3 flex gap-2">
          <Input readOnly value={visible ? "arvo_live_4f87a2d3a91b5c0f8e3b2a1d4a7c" : key} className="h-8 text-xs font-mono" />
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => { navigator.clipboard.writeText(key); toast("Copied"); }}>
            <Copy className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      <Button size="sm" onClick={() => toast.success("New key generated")}>Generate new key</Button>
    </div>
  );
}

function ConnectedAppsSection() {
  const apps = [
    { n: "GitHub", s: "Connected as alex-arvo", c: true },
    { n: "Vercel", s: "Connected · 3 projects", c: true },
    { n: "Linear", s: "Connected", c: true },
    { n: "Slack", s: "Not connected", c: false },
    { n: "Figma", s: "Not connected", c: false },
    { n: "Notion", s: "Not connected", c: false },
  ];
  return (
    <div className="space-y-3">
      <SectionHeader title="Connected Apps" description="Plug Arvo into the rest of your stack." />
      <div className="space-y-2">
        {apps.map((i) => (
          <div key={i.n} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-8 w-8 shrink-0 rounded-md bg-muted grid place-items-center text-xs font-mono">{i.n[0]}</div>
              <div className="min-w-0">
                <p className="text-sm font-medium">{i.n}</p>
                <p className="text-[11px] text-muted-foreground truncate">{i.s}</p>
              </div>
            </div>
            <Button variant={i.c ? "outline" : "default"} size="sm" className="h-7 text-xs shrink-0" onClick={() => toast(i.c ? `Managing ${i.n}` : `Connecting ${i.n}…`)}>
              {i.c ? "Manage" : "Connect"}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SecuritySection() {
  return (
    <div className="space-y-2">
      <SectionHeader title="Security" description="Keep your account safe." />
      <Row label="Two-factor authentication" description="Require a code from your authenticator app.">
        <Switch />
      </Row>
      <Row label="Login alerts" description="Email me on new sign-ins.">
        <Switch defaultChecked />
      </Row>
      <Row label="Session timeout" description="Sign out after inactivity.">
        <Button variant="outline" size="sm" className="h-8 text-xs">30 min</Button>
      </Row>
      <Separator className="my-4" />
      <div className="rounded-xl border border-border bg-card p-4">
        <p className="text-sm font-medium">Active sessions</p>
        <ul className="mt-3 space-y-2 text-[12px]">
          <li className="flex justify-between"><span>MacBook Pro · Safari</span><span className="text-[10px] text-muted-foreground font-mono">Now · this device</span></li>
          <li className="flex justify-between"><span>iPhone · iOS app</span><span className="text-[10px] text-muted-foreground font-mono">2h ago</span></li>
        </ul>
        <Button variant="outline" size="sm" className="mt-3 h-7 text-xs" onClick={() => toast("Signed out all other sessions")}>Sign out other sessions</Button>
      </div>
    </div>
  );
}

function BillingSection() {
  return (
    <div className="space-y-5">
      <SectionHeader title="Billing" description="Manage your plan and payment method." />
      <div className="rounded-xl border border-border p-5 bg-gradient-to-br from-primary/10 to-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Badge className="text-[10px]">Pro</Badge>
            <h3 className="mt-2 text-lg font-semibold">$20<span className="text-sm text-muted-foreground">/month</span></h3>
            <p className="text-xs text-muted-foreground mt-0.5">Renews on July 16, 2026</p>
          </div>
          <Button variant="outline" size="sm" className="h-8">Manage plan</Button>
        </div>
      </div>
      <div className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
        Invoices and payment history will appear here.
      </div>
    </div>
  );
}
