import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/button";
import { XosLogo } from "@/shared/components/xos-logo";
import { ArrowRight, Sparkles } from "lucide-react";
import { hasSupabaseCallbackFragment } from "@/infrastructure/auth/auth-redirect";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { postAuthDestination } from "@/domains/profile";

export const Route = createFileRoute("/")({
  beforeLoad: async () => {
    if (typeof window === "undefined" || hasSupabaseCallbackFragment(window.location.hash)) return;
    const session = await getSupabaseAuth().getSession();
    if (session.ok && session.value) {
      const destination = await postAuthDestination("/home", session.value.identity.displayName);
      throw redirect({ to: destination as "/home" });
    }
  },
  head: () => ({
    meta: [
      { title: "Arvo — Think. Build. Execute." },
      { name: "description", content: "Your AI-powered personal operating system." },
    ],
  }),
  component: Splash,
});

function Splash() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (hasSupabaseCallbackFragment(window.location.hash)) {
      window.location.replace(`/auth/callback${window.location.search}${window.location.hash}`);
      return;
    }
    setMounted(true);
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* Animated gradient orbs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-primary/30 blur-3xl animate-float" />
        <div
          className="absolute top-1/3 -left-40 h-96 w-96 rounded-full bg-primary/20 blur-3xl animate-float"
          style={{ animationDelay: "1.5s" }}
        />
        <div
          className="absolute bottom-0 right-0 h-[500px] w-[500px] rounded-full bg-primary/15 blur-3xl animate-float"
          style={{ animationDelay: "3s" }}
        />
      </div>
      <div className="absolute inset-0 bg-grid opacity-[0.07] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />

      {/* Floating particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            className="absolute block rounded-full bg-primary/40"
            style={{
              left: `${(i * 37) % 100}%`,
              top: `${(i * 53) % 100}%`,
              width: `${2 + (i % 3)}px`,
              height: `${2 + (i % 3)}px`,
              animation: `float-slow ${6 + (i % 5)}s ease-in-out ${i * 0.2}s infinite`,
              opacity: 0.5,
            }}
          />
        ))}
      </div>

      {/* Top nav */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <XosLogo />
        <Link
          to="/landing"
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Learn more →
        </Link>
      </header>

      {/* Center */}
      <main className="relative z-10 flex min-h-[calc(100vh-88px)] flex-col items-center justify-center px-6 text-center">
        <div
          className={`transition-all duration-1000 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
        >
          {/* Logo glow */}
          <div className="relative mx-auto mb-10 grid h-20 w-20 place-items-center">
            <div className="absolute inset-0 rounded-3xl bg-primary/40 blur-2xl animate-pulse" />
            <div className="relative grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-primary to-primary/40 shadow-glow ring-1 ring-inset ring-white/10">
              <span className="text-3xl font-bold text-primary-foreground">A</span>
            </div>
          </div>

          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-card/50 px-3 py-1 text-[11px] text-muted-foreground backdrop-blur">
            <Sparkles className="h-3 w-3 text-primary" /> AI-native · Built for builders
          </div>

          <h1 className="text-5xl md:text-7xl font-semibold tracking-tight leading-[1.05]">
            <span className="text-gradient">Think. Build. Execute.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-md text-base md:text-lg text-muted-foreground">
            Your AI-powered personal operating system.
          </p>

          <div
            className={`mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 transition-all duration-1000 delay-300 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          >
            <Link to="/signup" className="w-full sm:w-auto">
              <Button size="lg" className="h-12 w-full sm:w-auto px-8 gap-2 shadow-glow">
                Get Started <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="h-12 w-full sm:w-auto px-8 bg-card/40 backdrop-blur"
              >
                Sign In
              </Button>
            </Link>
          </div>

          <p className="mt-8 text-xs text-muted-foreground">
            No credit card · Free forever for individuals
          </p>
        </div>
      </main>
    </div>
  );
}
