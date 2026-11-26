import type { ReactNode } from "react";

export function DetailSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-t border-border/50 pt-4 first:border-t-0 first:pt-0">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}
