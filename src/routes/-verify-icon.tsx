export function VerifyIcon({ success = false }: { success?: boolean }) {
  return (
    <div className={`relative mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br p-3 shadow-glow ${success ? "from-success/80 to-success" : "from-primary to-primary/70"}`} aria-hidden="true">
      <svg viewBox="0 0 32 32" className="h-full w-full text-primary-foreground/90" fill="none">
        <rect x="4.5" y="7" width="23" height="18" rx="3" fill="currentColor" fillOpacity=".16" stroke="currentColor" strokeWidth="1.5" />
        <path d="m6.5 9.5 8.1 6.3a2.25 2.25 0 0 0 2.8 0l8.1-6.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="m6.5 22 6.2-5.1M25.5 22l-6.2-5.1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".7" />
      </svg>
      <span className={`absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border-2 border-card ${success ? "bg-success" : "bg-success"}`}>
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-[#071016]" fill="none"><path d="m3.5 8.2 2.8 2.8 6.2-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
    </div>
  );
}
