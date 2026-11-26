import type { ReactNode } from "react";

export function SectionLabel({
  children,
  count,
  className = "",
}: {
  children: ReactNode;
  count?: number;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {children}
      </p>
      <div className="h-px flex-1 border-b border-border/60" aria-hidden="true" />
      {count !== undefined && (
        <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">{count}</span>
      )}
    </div>
  );
}
