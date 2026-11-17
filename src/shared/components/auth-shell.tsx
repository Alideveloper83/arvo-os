import { Link } from "@tanstack/react-router";
import { XosLogo } from "@/shared/components/xos-logo";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { authCallbackUrl } from "@/infrastructure/auth/auth-redirect";
import type { ReactNode, RefObject } from "react";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export function AuthShell({
  title, subtitle, children, footer, compact = false, brandLabel, quiet = false, centerHeader = false, headingRef,
}: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; compact?: boolean; brandLabel?: string; quiet?: boolean; centerHeader?: boolean; headingRef?: RefObject<HTMLHeadingElement | null> }) {
  return (
    <div className={`relative flex min-h-dvh items-center justify-center overflow-x-hidden px-4 text-foreground selection:bg-primary/30 sm:px-6 ${quiet ? "bg-[#07080D] py-6" : "bg-background py-8"} ${compact ? "py-4 sm:py-5" : ""}`}>
      {quiet && <><div className="pointer-events-none absolute -left-32 top-1/2 h-[500px] w-[500px] -translate-y-1/2 rounded-full bg-[#8B7CFF]/25 blur-3xl" aria-hidden="true" /><div className="pointer-events-none absolute -bottom-32 -right-24 h-[400px] w-[400px] rounded-full bg-[#5CE1C6]/10 blur-3xl" aria-hidden="true" /></>}
      {!quiet && <><div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" aria-hidden="true" /><div className="pointer-events-none absolute inset-0 bg-radial-fade opacity-70" aria-hidden="true" /></>}
      <div className={`relative z-10 w-full ${quiet ? "max-w-[400px] motion-safe:animate-fade-up" : "max-w-md"}`}>
        <div className={`flex justify-center ${compact ? "mb-3" : "mb-6"}`}><div className="rounded-2xl border border-primary/20 bg-primary/5 px-3 py-2 shadow-glow"><Link to="/" className="flex items-center"><XosLogo className={brandLabel ? "[&>span]:hidden" : ""} />{brandLabel && <span className="text-base font-semibold tracking-tight">{brandLabel}</span>}</Link></div></div>
        <div className={`rounded-2xl border shadow-elevated ${quiet ? "border-white/[0.10] bg-[#0E1118]/[0.85] p-8 shadow-[0_0_60px_rgba(139,124,255,0.15)] backdrop-blur-xl" : "glass bg-card/90"} ${compact ? "p-5 sm:p-6" : quiet ? "" : "p-6 sm:p-8"}`}>
          <h1 ref={headingRef} tabIndex={centerHeader ? -1 : undefined} className={`text-2xl font-semibold tracking-tight ${centerHeader ? "text-center focus:outline-none" : ""}`}>{title}</h1>
          {subtitle && <p className={`mt-1.5 text-sm text-muted-foreground ${centerHeader ? "text-center" : ""}`}>{subtitle}</p>}
          <div className={compact ? "mt-4" : "mt-7"}>{children}</div>
          {footer && <div className="mt-6 text-center text-xs text-muted-foreground">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export function OAuthButtons({
  disabled,
  onError,
  onBeforeStart,
  redirectTo,
  compact = false,
  split = false,
  rememberLastProvider = false,
}: {
  disabled?: boolean;
  onError?: (message: string) => void;
  onBeforeStart?: (provider: "github" | "google") => Promise<boolean>;
  redirectTo?: string;
  compact?: boolean;
  split?: boolean;
  rememberLastProvider?: boolean;
}) {
  const [providerLoading, setProviderLoading] = useState<"github" | "google" | null>(null);
  const [lastProvider, setLastProvider] = useState<"github" | "google" | null>(null);
  useEffect(() => {
    if (!rememberLastProvider) return;
    try {
      const stored = window.localStorage.getItem("arvo:last-auth-provider");
      if (stored === "github" || stored === "google") setLastProvider(stored);
    } catch { /* unavailable storage does not block OAuth */ }
  }, [rememberLastProvider]);
  const handle = async (provider: "github" | "google") => {
    setProviderLoading(provider);
    if (rememberLastProvider) {
      try { window.localStorage.setItem("arvo:last-auth-provider", provider); } catch { /* unavailable storage is harmless */ }
    }
    try {
      if (onBeforeStart && !(await onBeforeStart(provider))) return;
      const result = await getSupabaseAuth().signInWithOAuth(provider, redirectTo ?? authCallbackUrl("/home"));
      if (!result.ok) onError?.(result.error.message);
    } catch (error) {
      onError?.(error instanceof Error ? error.message : "Authentication is not configured.");
    } finally {
      setProviderLoading(null);
    }
  };
  return (
    <div className={split ? "grid grid-cols-2 gap-3" : compact ? "space-y-2" : "space-y-2.5"}>
      <button
        type="button"
        disabled={disabled || Boolean(providerLoading)}
        onClick={() => void handle("github")}
        className={`relative inline-flex w-full items-center justify-center gap-2 rounded-[10px] border border-input bg-background/60 text-sm font-medium transition-colors hover:border-foreground/20 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${split ? "h-11" : compact ? "h-10" : "h-11"}`}
      >
        {providerLoading === "github" ? <Loader2 className="h-4 w-4 animate-spin" /> : <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.18 1.18.92-.26 1.91-.39 2.9-.39s1.98.13 2.9.39c2.21-1.49 3.18-1.18 3.18-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.41-5.25 5.69.41.35.78 1.05.78 2.11v3.13c0 .31.21.67.8.56 4.56-1.53 7.85-5.83 7.85-10.91C23.5 5.65 18.35.5 12 .5z"/></svg>}
        <span className="max-[360px]:hidden">{split ? "GitHub" : "Continue with GitHub"}</span>
        {rememberLastProvider && lastProvider === "github" && <span className="absolute -right-2 top-0 z-10 -translate-y-1/2 whitespace-nowrap rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">Last used</span>}
      </button>
      <button
        type="button"
        disabled={disabled || Boolean(providerLoading)}
        onClick={() => void handle("google")}
        className={`relative inline-flex w-full items-center justify-center gap-2 rounded-[10px] border border-input bg-background/60 text-sm font-medium transition-colors hover:border-foreground/20 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${split ? "h-11" : compact ? "h-10" : "h-11"}`}
      >
        {providerLoading === "google" ? <Loader2 className="h-4 w-4 animate-spin" /> : <svg className="h-4 w-4" viewBox="0 0 24 24"><path fill="currentColor" d="M21.35 11.1H12v3.2h5.35c-.23 1.4-1.65 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.57-2.48C16.9 4.05 14.7 3 12 3 6.95 3 2.85 7.05 2.85 12.1S6.95 21.2 12 21.2c6.9 0 9.5-4.83 9.5-9.18 0-.62-.07-1.1-.15-1.92z"/></svg>}
        <span className="max-[360px]:hidden">{split ? "Google" : "Continue with Google"}</span>
        {rememberLastProvider && lastProvider === "google" && <span className="absolute -right-2 top-0 z-10 -translate-y-1/2 whitespace-nowrap rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">Last used</span>}
      </button>
    </div>
  );
}
