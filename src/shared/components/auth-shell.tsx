import { Link } from "@tanstack/react-router";
import { XosLogo } from "@/shared/components/xos-logo";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { authCallbackUrl } from "@/infrastructure/auth/auth-redirect";
import type { ReactNode } from "react";

export function AuthShell({
  title, subtitle, children, footer,
}: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-border bg-gradient-to-br from-card via-background to-background p-10">
        <div className="absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" />
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-primary/20 blur-3xl animate-float" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl animate-float" style={{ animationDelay: "2s" }} />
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

      <div className="flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm animate-fade-up">
          <div className="lg:hidden mb-8"><Link to="/"><XosLogo /></Link></div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-6 text-center text-xs text-muted-foreground">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export function OAuthButtons({ disabled, onError }: { disabled?: boolean; onError?: (message: string) => void }) {
  const handle = async (provider: "github" | "google") => {
    try {
      const result = await getSupabaseAuth().signInWithOAuth(provider, authCallbackUrl("/home"));
      if (!result.ok) onError?.(result.error.message);
    } catch (error) {
      onError?.(error instanceof Error ? error.message : "Authentication is not configured.");
    }
  };
  return (
    <div className="space-y-2.5">
      <button
        type="button"
        disabled={disabled}
        onClick={() => void handle("github")}
        className="inline-flex w-full h-10 items-center justify-center gap-2 rounded-md border border-input bg-background text-sm font-normal transition-colors hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.18 1.18.92-.26 1.91-.39 2.9-.39s1.98.13 2.9.39c2.21-1.49 3.18-1.18 3.18-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.41-5.25 5.69.41.35.78 1.05.78 2.11v3.13c0 .31.21.67.8.56 4.56-1.53 7.85-5.83 7.85-10.91C23.5 5.65 18.35.5 12 .5z"/></svg>
        Continue with GitHub
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => void handle("google")}
        className="inline-flex w-full h-10 items-center justify-center gap-2 rounded-md border border-input bg-background text-sm font-normal transition-colors hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24"><path fill="currentColor" d="M21.35 11.1H12v3.2h5.35c-.23 1.4-1.65 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.57-2.48C16.9 4.05 14.7 3 12 3 6.95 3 2.85 7.05 2.85 12.1S6.95 21.2 12 21.2c6.9 0 9.5-4.83 9.5-9.18 0-.62-.07-1.1-.15-1.92z"/></svg>
        Continue with Google
      </button>
    </div>
  );
}
