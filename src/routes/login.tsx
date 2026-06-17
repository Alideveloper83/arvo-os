import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { XosLogo } from "@/components/xos-logo";
import { ArrowRight, Github } from "lucide-react";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — Arvo" }] }),
  component: LoginPage,
});

function LoginPage() {
  return <AuthLayout mode="login" />;
}

export function AuthLayout({ mode }: { mode: "login" | "signup" }) {
  const isLogin = mode === "login";
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Left: visual */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-border bg-gradient-to-br from-card via-background to-background p-10">
        <div className="absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" />
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative">
          <Link to="/"><XosLogo /></Link>
        </div>
        <div className="relative">
          <blockquote className="max-w-md text-2xl font-medium leading-snug tracking-tight">
            "Arvo replaced Notion, Linear, and three custom dashboards. It's the first tool that feels like an extension of how I think."
          </blockquote>
          <p className="mt-5 text-sm text-muted-foreground">— Maya Chen, Founder at Lattice AI</p>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8"><XosLogo /></div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {isLogin ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isLogin ? "Sign in to your Arvo workspace." : "Start building with Arvo in seconds."}
          </p>

          <div className="mt-7 space-y-2.5">
            <Button variant="outline" className="w-full h-10 gap-2 font-normal">
              <Github className="h-4 w-4" /> Continue with GitHub
            </Button>
            <Button variant="outline" className="w-full h-10 gap-2 font-normal">
              <svg className="h-4 w-4" viewBox="0 0 24 24"><path fill="currentColor" d="M21.35 11.1H12v3.2h5.35c-.23 1.4-1.65 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.57-2.48C16.9 4.05 14.7 3 12 3 6.95 3 2.85 7.05 2.85 12.1S6.95 21.2 12 21.2c6.9 0 9.5-4.83 9.5-9.18 0-.62-.07-1.1-.15-1.92z"/></svg>
              Continue with Google
            </Button>
          </div>

          <div className="my-6 flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">or</span>
            <Separator className="flex-1" />
          </div>

          <form className="space-y-3.5" onSubmit={(e) => e.preventDefault()}>
            {!isLogin && (
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs">Full name</Label>
                <Input id="name" placeholder="Alex Karpov" className="h-10" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs">Email</Label>
              <Input id="email" type="email" placeholder="you@company.com" className="h-10" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs">Password</Label>
                {isLogin && <a href="#" className="text-[11px] text-muted-foreground hover:text-foreground">Forgot?</a>}
              </div>
              <Input id="password" type="password" placeholder="••••••••" className="h-10" />
            </div>
            <Button className="w-full h-10 gap-2 mt-2">
              {isLogin ? "Sign in" : "Create account"} <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            {isLogin ? (
              <>Don't have an account? <Link to="/signup" className="text-foreground hover:underline">Sign up</Link></>
            ) : (
              <>Already have one? <Link to="/login" className="text-foreground hover:underline">Sign in</Link></>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
