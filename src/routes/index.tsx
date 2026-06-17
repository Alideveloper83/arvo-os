import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { XosLogo } from "@/components/xos-logo";
import {
  ArrowRight, Sparkles, Brain, Workflow, ShieldCheck, Zap, Github,
  LayoutDashboard, FolderKanban, BookOpen, Bot, CheckSquare, Command,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Arvo — The AI Execution Platform for Builders" },
      { name: "description", content: "Think, plan, build, deploy, and manage projects from one AI-powered workspace. Arvo orchestrates Claude, GPT, Gemini, Lovable, v0, and Cursor for you." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <XosLogo />
          <nav className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#modules" className="hover:text-foreground transition-colors">Modules</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
            <a href="#changelog" className="hover:text-foreground transition-colors">Changelog</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login"><Button variant="ghost" size="sm" className="h-8">Sign in</Button></Link>
            <Link to="/signup"><Button size="sm" className="h-8 gap-1.5">Get started <ArrowRight className="h-3.5 w-3.5" /></Button></Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="absolute inset-0 bg-radial-fade" />
        <div className="relative mx-auto max-w-6xl px-6 pt-24 pb-20 md:pt-32 md:pb-28 text-center">
          <Badge variant="secondary" className="mb-6 gap-1.5 border border-border/60 px-3 py-1 text-xs">
            <Sparkles className="h-3 w-3 text-primary" /> Introducing Arvo 1.0
          </Badge>
          <h1 className="mx-auto max-w-3xl text-5xl md:text-7xl font-semibold tracking-tight leading-[1.05]">
            <span className="text-gradient">Think. Plan. Build.</span>
            <br />
            Ship — from one workspace.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base md:text-lg text-muted-foreground leading-relaxed">
            Arvo is the AI-powered execution platform that orchestrates Claude, GPT, Gemini,
            Lovable, v0, and Cursor — so you can take any idea from spark to deployed product.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/signup">
              <Button size="lg" className="h-11 gap-2 px-6 shadow-glow">
                Start building free <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Button variant="outline" size="lg" className="h-11 gap-2 px-6">
              <Github className="h-4 w-4" /> Star on GitHub
            </Button>
          </div>
          <p className="mt-5 text-xs text-muted-foreground">
            No credit card · Open beta · Free forever for individuals
          </p>

          {/* App preview */}
          <div className="relative mx-auto mt-16 max-w-5xl">
            <div className="absolute -inset-8 bg-primary/20 blur-3xl rounded-full opacity-40" />
            <div className="relative rounded-2xl border border-border/80 bg-card shadow-elevated overflow-hidden">
              <div className="flex items-center gap-1.5 border-b border-border/60 bg-muted/30 px-4 py-2.5">
                <div className="h-2.5 w-2.5 rounded-full bg-muted-foreground/30" />
                <div className="h-2.5 w-2.5 rounded-full bg-muted-foreground/30" />
                <div className="h-2.5 w-2.5 rounded-full bg-muted-foreground/30" />
                <div className="ml-3 font-mono text-[11px] text-muted-foreground">arvo.app/dashboard</div>
              </div>
              <div className="grid grid-cols-12 min-h-[420px]">
                <div className="col-span-3 border-r border-border/60 bg-sidebar p-3 hidden md:block">
                  <div className="space-y-1">
                    {[LayoutDashboard, FolderKanban, CheckSquare, BookOpen, Sparkles, Bot].map((I, i) => (
                      <div key={i} className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs ${i===0 ? "bg-accent text-foreground" : "text-muted-foreground"}`}>
                        <I className="h-3.5 w-3.5" />
                        <div className="h-2 w-16 rounded bg-current opacity-40" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="col-span-12 md:col-span-9 p-6 space-y-4 text-left">
                  <div className="flex gap-3">
                    <div className="flex-1 rounded-xl border border-border/60 bg-muted/20 p-4">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Active projects</div>
                      <div className="mt-1 text-2xl font-semibold">12</div>
                    </div>
                    <div className="flex-1 rounded-xl border border-border/60 bg-muted/20 p-4">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Tasks today</div>
                      <div className="mt-1 text-2xl font-semibold">24</div>
                    </div>
                    <div className="flex-1 rounded-xl border border-border/60 bg-gradient-to-br from-primary/20 to-transparent p-4">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">AI runs</div>
                      <div className="mt-1 text-2xl font-semibold">1,284</div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/60 p-4 space-y-2">
                    {["Ship landing v2", "Review pull request #432", "Draft launch tweet", "Sync skills graph"].map((t, i) => (
                      <div key={i} className="flex items-center gap-3 text-sm">
                        <div className={`h-3.5 w-3.5 rounded border ${i<2 ? "bg-primary border-primary" : "border-border"}`} />
                        <span className={i<2 ? "text-muted-foreground line-through" : ""}>{t}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Logos */}
      <section className="border-y border-border/60 bg-muted/20 py-10">
        <div className="mx-auto max-w-6xl px-6">
          <p className="text-center text-xs uppercase tracking-widest text-muted-foreground">
            Trusted by builders shipping at
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-12 gap-y-4 text-sm font-medium text-muted-foreground/70">
            {["Vercel", "Linear", "Supabase", "Anthropic", "Stripe", "Raycast"].map((n) => (
              <span key={n} className="font-mono">{n}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-24">
        <div className="max-w-2xl">
          <Badge variant="secondary" className="text-xs">Built for speed</Badge>
          <h2 className="mt-4 text-3xl md:text-4xl font-semibold tracking-tight">
            Everything you need.<br/>
            <span className="text-muted-foreground">Nothing you don't.</span>
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-px overflow-hidden rounded-2xl border border-border bg-border">
          {[
            { icon: Brain, title: "Second brain", text: "Capture, link, and search your notes, docs, and decisions with embeddings under the hood." },
            { icon: Workflow, title: "Agent workflows", text: "Compose autonomous agents that plan, execute, and report — across your tools." },
            { icon: Command, title: "Keyboard-first", text: "Every action one shortcut away. Command palette built into every surface." },
            { icon: Zap, title: "Realtime sync", text: "Multiplayer-grade collaboration. Local-first with conflict-free updates." },
            { icon: ShieldCheck, title: "Private by design", text: "End-to-end encrypted vaults. Your data, your models, your keys." },
            { icon: Sparkles, title: "Skill graph", text: "Track what you know, what you're learning, and what's next — visualized." },
          ].map((f) => (
            <div key={f.title} className="group bg-card p-6 transition-colors hover:bg-accent/30">
              <div className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-background">
                <f.icon className="h-4 w-4 text-primary" />
              </div>
              <h3 className="mt-4 text-base font-medium">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-gradient-to-b from-background to-muted/30">
        <div className="mx-auto max-w-4xl px-6 py-24 text-center">
          <h2 className="text-3xl md:text-5xl font-semibold tracking-tight">
            Run your work like an operating system.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
            Join 12,000+ builders who replaced 8 tools with one beautifully fast workspace.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link to="/signup"><Button size="lg" className="h-11 px-6 shadow-glow">Start for free</Button></Link>
            <Button variant="outline" size="lg" className="h-11 px-6">Book a demo</Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <XosLogo />
            <span>© 2026 Arvo Labs</span>
          </div>
          <div className="flex gap-5">
            <a href="#" className="hover:text-foreground">Privacy</a>
            <a href="#" className="hover:text-foreground">Terms</a>
            <a href="#" className="hover:text-foreground">Status</a>
            <a href="#" className="hover:text-foreground">Twitter</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
