export function SurfacePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <div className="p-6">
      <div className="rounded-xl border border-dashed border-border p-12 text-center">
        <h1 className="text-sm font-medium">{title}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
