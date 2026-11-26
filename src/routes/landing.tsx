import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { XosLogo } from "@/shared/components/xos-logo";
import {
  ArrowRight,
  Sparkles,
  Brain,
  Workflow,
  ShieldCheck,
  Zap,
  Github,
  LayoutDashboard,
  FolderKanban,
  BookOpen,
  Bot,
  CheckSquare,
  Command,
} from "lucide-react";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { postAuthDestination } from "@/domains/profile";

export const Route = createFileRoute("/landing")({
  beforeLoad: async () => {
    const session = await getSupabaseAuth().getSession();
    if (session.ok && session.value) {
      const destination = await postAuthDestination("/home", session.value.identity.displayName);
      throw redirect({ to: destination as "/home" });
    }
  },
  head: () => ({
    meta: [
      { title: "Arvo — The AI Execution Platform for Builders" },
      {
        name: "description",
        content: "Think, plan, build, deploy, and manage projects from one AI-powered workspace.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link to="/">
            <XosLogo />
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#modules" className="hover:text-foreground transition-colors">
              Modules
            </a>
            <a href="#pricing" className="hover:text-foreground transition-colors">
              Pricing
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login">
              <Button variant="ghost" size="sm" className="h-8">
                Sign in
              </Button>
            </Link>
            <Link to="/signup">
              <Button size="sm" className="h-8 gap-1.5">
                Get started <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="absolute inset-0 bg-radial-fade" />
        <div className="relative mx-auto max-w-6xl px-6 pt-24 pb-20 md:pt-32 md:pb-28 text-center">
          <Badge
            variant="secondary"
            className="mb-6 gap-1.5 border border-border/60 px-3 py-1 text-xs"
          >
            <Sparkles className="h-3 w-3 text-primary" /> Introducing Arvo 1.0
          </Badge>
          <h1 className="mx-auto max-w-3xl text-5xl md:text-7xl font-semibold tracking-tight leading-[1.05]">
            <span className="text-gradient">Think. Plan. Build.</span>
            <br />
            Ship — from one workspace.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base md:text-lg text-muted-foreground leading-relaxed">
            Arvo orchestrates Claude, GPT, Gemini, Lovable, v0, and Cursor — so you can take any
            idea from spark to deployed product.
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
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-24">
        <div className="max-w-2xl">
          <Badge variant="secondary" className="text-xs">
            Built for speed
          </Badge>
          <h2 className="mt-4 text-3xl md:text-4xl font-semibold tracking-tight">
            Everything you need.
            <br />
            <span className="text-muted-foreground">Nothing you don't.</span>
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-px overflow-hidden rounded-2xl border border-border bg-border">
          {[
            {
              icon: Brain,
              title: "Second brain",
              text: "Capture, link, and search notes with embeddings.",
            },
            {
              icon: Workflow,
              title: "Agent workflows",
              text: "Compose autonomous agents across your tools.",
            },
            {
              icon: Command,
              title: "Keyboard-first",
              text: "Command palette built into every surface.",
            },
            { icon: Zap, title: "Realtime sync", text: "Local-first with conflict-free updates." },
            { icon: ShieldCheck, title: "Private by design", text: "End-to-end encrypted vaults." },
            { icon: Sparkles, title: "Skill graph", text: "Track what you know and what's next." },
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

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <XosLogo />
            <span>© 2026 Arvo Labs</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
