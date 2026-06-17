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
import { User, Bell, Palette, KeyRound, CreditCard, Plug } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings — Arvo" }] }),
  component: SettingsPage,
});

const sections = [
  { id: "profile", label: "Profile", icon: User },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "integrations", label: "Integrations", icon: Plug },
  { id: "api", label: "API keys", icon: KeyRound },
  { id: "billing", label: "Billing", icon: CreditCard },
];

function SettingsPage() {
  const [active, setActive] = useState("profile");
  const { theme, toggle } = useTheme();

  return (
    <div>
      <PageHeader title="Settings" description="Manage your workspace and preferences." />
      <div className="grid grid-cols-12">
        <aside className="col-span-12 md:col-span-3 lg:col-span-2 border-r border-border p-4">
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

        <section className="col-span-12 md:col-span-9 lg:col-span-10 p-6 max-w-2xl">
          {active === "profile" && (
            <div className="space-y-6">
              <SectionHeader title="Profile" description="Update your personal information." />
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16"><AvatarFallback className="bg-primary/20 text-primary">AK</AvatarFallback></Avatar>
                <div>
                  <Button variant="outline" size="sm" className="h-8">Upload avatar</Button>
                  <p className="text-[11px] text-muted-foreground mt-1.5">JPG, PNG or GIF. Max 2MB.</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="First name" defaultValue="Alex" />
                <Field label="Last name" defaultValue="Karpov" />
                <Field label="Email" defaultValue="alex@arvo.dev" className="col-span-2" />
                <Field label="Username" defaultValue="@alex" className="col-span-2" />
              </div>
              <Separator />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm">Cancel</Button>
                <Button size="sm">Save changes</Button>
              </div>
            </div>
          )}

          {active === "appearance" && (
            <div className="space-y-6">
              <SectionHeader title="Appearance" description="Customize how Arvo looks for you." />
              <Row label="Theme" description="Switch between light and dark.">
                <Button variant="outline" size="sm" className="h-8" onClick={toggle}>
                  {theme === "dark" ? "Dark" : "Light"}
                </Button>
              </Row>
              <Row label="Accent color" description="Used across buttons and highlights.">
                <div className="flex gap-2">
                  {["#7c5cff", "#10b981", "#f59e0b", "#ec4899", "#06b6d4"].map((c) => (
                    <button key={c} className="h-6 w-6 rounded-full ring-2 ring-offset-2 ring-offset-background ring-border hover:ring-foreground transition" style={{ background: c }} />
                  ))}
                </div>
              </Row>
              <Row label="Reduce motion" description="Minimize animations across the app.">
                <Switch />
              </Row>
              <Row label="Compact mode" description="Tighter spacing and smaller fonts.">
                <Switch />
              </Row>
            </div>
          )}

          {active === "notifications" && (
            <div className="space-y-6">
              <SectionHeader title="Notifications" description="Decide what you want to be notified about." />
              {[
                { l: "Task assignments", d: "When someone assigns you a task." },
                { l: "Mentions", d: "When someone @mentions you anywhere." },
                { l: "Agent completions", d: "When an AI workflow finishes." },
                { l: "Weekly digest", d: "Summary every Monday morning." },
              ].map((n) => (
                <Row key={n.l} label={n.l} description={n.d}><Switch defaultChecked /></Row>
              ))}
            </div>
          )}

          {active === "integrations" && (
            <div className="space-y-6">
              <SectionHeader title="Integrations" description="Connect Arvo to your favorite tools." />
              <div className="space-y-2">
                {[
                  { n: "GitHub", s: "Connected", c: true },
                  { n: "Linear", s: "Connected", c: true },
                  { n: "Slack", s: "Not connected", c: false },
                  { n: "Figma", s: "Not connected", c: false },
                  { n: "Notion", s: "Not connected", c: false },
                ].map((i) => (
                  <div key={i.n} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-md bg-muted grid place-items-center text-xs font-mono">{i.n[0]}</div>
                      <div>
                        <p className="text-sm font-medium">{i.n}</p>
                        <p className="text-[11px] text-muted-foreground">{i.s}</p>
                      </div>
                    </div>
                    <Button variant={i.c ? "outline" : "default"} size="sm" className="h-7 text-xs">
                      {i.c ? "Manage" : "Connect"}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {active === "api" && (
            <div className="space-y-6">
              <SectionHeader title="API keys" description="Use these to authenticate with the Arvo API." />
              <div className="rounded-lg border border-border p-4 font-mono text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Production</span>
                  <Badge variant="secondary" className="text-[9px]">Active</Badge>
                </div>
                <div className="mt-2 text-foreground">arvo_live_•••••••••••••••••••••••••• 4a7c</div>
              </div>
              <Button size="sm">Generate new key</Button>
            </div>
          )}

          {active === "billing" && (
            <div className="space-y-6">
              <SectionHeader title="Billing" description="Manage your plan and payment method." />
              <div className="rounded-xl border border-border p-5 bg-gradient-to-br from-primary/10 to-card">
                <div className="flex items-center justify-between">
                  <div>
                    <Badge className="text-[10px]">Pro</Badge>
                    <h3 className="mt-2 text-lg font-semibold">$20/month</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Renews on July 16, 2026</p>
                  </div>
                  <Button variant="outline" size="sm">Manage plan</Button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function SectionHeader({ title, description }: { title: string; description: string }) {
  return (
    <div>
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
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-[11px] text-muted-foreground mt-0.5">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
