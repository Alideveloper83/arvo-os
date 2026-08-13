export function XosLogo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="relative grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-primary/40 shadow-glow">
        <span className="text-[11px] font-bold text-primary-foreground tracking-tight">A</span>
        <span className="absolute -inset-px rounded-lg ring-1 ring-inset ring-white/10" />
      </div>
      <span className="text-base font-semibold tracking-tight">Arvo</span>
    </div>
  );
}
