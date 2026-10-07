import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import confetti from "canvas-confetti";
import { Button } from "@/shared/ui/button";
import { XosLogo } from "@/shared/components/xos-logo";
import { ArrowRight, Sparkles } from "lucide-react";

export const Route = createFileRoute("/complete")({
  head: () => ({ meta: [
    { title: "Welcome to Arvo" },
    { name: "description", content: "Your Arvo workspace is ready." },
    { property: "og:title", content: "Welcome to Arvo" },
    { property: "og:description", content: "Your Arvo workspace is ready." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Complete,
});

function Complete() {
  const navigate = useNavigate();
  useEffect(() => {
    const fire = (origin: { x: number; y: number }, particleCount: number) =>
      confetti({ particleCount, spread: 70, origin, colors: ["#4F46E5", "#22C55E", "#F59E0B", "#FAFAFA"] });
    fire({ x: 0.2, y: 0.6 }, 60);
    fire({ x: 0.8, y: 0.6 }, 60);
    setTimeout(() => fire({ x: 0.5, y: 0.4 }, 80), 250);
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="absolute -top-32 left-1/2 h-96 w-[800px] -translate-x-1/2 rounded-full bg-primary/25 blur-3xl animate-float" />
      <div className="absolute inset-0 bg-grid opacity-[0.06] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />

      <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <XosLogo />
      </header>

      <main className="relative z-10 flex min-h-[calc(100vh-80px)] flex-col items-center justify-center px-6 text-center">
        <div className="animate-fade-up">
          <div className="relative mx-auto mb-8 grid h-20 w-20 place-items-center">
            <div className="absolute inset-0 rounded-3xl bg-primary/40 blur-2xl animate-pulse" />
            <div className="relative grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-primary to-primary/40 shadow-glow ring-1 ring-inset ring-white/10">
              <Sparkles className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-5xl md:text-6xl font-semibold tracking-tight">
            <span className="text-gradient">Welcome to Arvo.</span>
          </h1>
          <p className="mt-4 max-w-md mx-auto text-base text-muted-foreground">
            Your operating system is ready.
          </p>
          <Button size="lg" className="mt-8 h-12 px-8 gap-2 shadow-glow" onClick={() => navigate({ to: "/home" })}>
            Enter Arvo <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
