import { AlertTriangle, Check, Loader2 } from "lucide-react";
import type { ReactNode, RefObject } from "react";

export type AuthStatusVariant = "loading" | "success" | "error";

const variantStyles: Record<AuthStatusVariant, { icon: typeof Loader2; iconBox: string; iconClass: string }> = {
  loading: {
    icon: Loader2,
    iconBox: "bg-gradient-to-br from-[#7A6BF0] to-[#8B7CFF] shadow-[0_0_30px_rgba(139,124,255,0.2)]",
    iconClass: "motion-safe:animate-spin motion-reduce:animate-pulse text-white duration-1000",
  },
  success: {
    icon: Check,
    iconBox: "bg-gradient-to-br from-[#5CE1C6] to-[#3FC9AC] shadow-[0_0_30px_rgba(92,225,198,0.2)]",
    iconClass: "text-[#071016]",
  },
  error: {
    icon: AlertTriangle,
    iconBox: "bg-gradient-to-br from-[#F5B14C]/80 to-[#D98727] shadow-[0_0_30px_rgba(245,177,76,0.2)]",
    iconClass: "text-white",
  },
};

export function AuthStatusState({ variant, children, headingRef }: { variant: AuthStatusVariant; children?: ReactNode; headingRef?: RefObject<HTMLDivElement | null> }) {
  const styles = variantStyles[variant];
  const Icon = styles.icon;
  const role = variant === "error" ? "alert" : "status";

  return (
    <div ref={headingRef} className="motion-safe:animate-fade-up text-center" role={role} aria-live="polite">
      <div className={`mx-auto grid h-16 w-16 place-items-center rounded-2xl ${styles.iconBox}`} aria-hidden="true">
        <Icon className={`h-8 w-8 ${styles.iconClass}`} />
      </div>
      {variant === "loading" ? (
        <div className="mt-6 h-[3px] w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-primary motion-reduce:animate-pulse" />
        </div>
      ) : children}
    </div>
  );
}
