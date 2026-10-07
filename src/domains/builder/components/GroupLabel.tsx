import type { ReactNode } from "react";

/**
 * Forge group heading — an eyebrow label on a hairline. Groups the control
 * surfaces (build control / execution / observability / environment) through
 * typography and dividers instead of nested card containers.
 */
export function GroupLabel({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/80">{children}</p>
      <div className="h-px flex-1 bg-border/50" />
    </div>
  );
}
