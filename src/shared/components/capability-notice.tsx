export function CapabilityNotice({
  title,
  description,
  compact = false,
  className = "",
}: {
  title: string;
  description: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`mx-auto max-w-xl rounded-xl border border-dashed border-border text-center ${compact ? "p-12" : "p-8"} ${className}`}
    >
      <h2 className={compact ? "text-sm font-medium" : "text-lg font-semibold"}>{title}</h2>
      <p
        className={
          compact ? "mt-1 text-xs text-muted-foreground" : "mt-2 text-sm text-muted-foreground"
        }
      >
        {description}
      </p>
    </div>
  );
}
