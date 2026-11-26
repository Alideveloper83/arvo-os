import { Skeleton } from "@/shared/ui/skeleton";

export function AppShellSkeleton() {
  return (
    <div className="min-h-dvh bg-background" aria-busy="true" aria-label="Loading ArVO">
      <div className="flex min-h-dvh w-full">
        <aside className="hidden w-64 shrink-0 border-r border-border/60 p-4 md:block">
          <Skeleton className="mb-8 h-8 w-28" />
          <div className="space-y-3">
            {["w-40", "w-32", "w-44", "w-36", "w-28"].map((width) => <Skeleton key={width} className={`h-8 ${width}`} />)}
          </div>
        </aside>
        <main className="min-w-0 flex-1">
          <header className="flex h-14 items-center justify-between border-b border-border/60 px-4 sm:px-6">
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </header>
          <section className="space-y-6 p-4 sm:p-6">
            <div className="space-y-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-72 max-w-full" /></div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-28" />)}</div>
            <Skeleton className="h-64 w-full" />
          </section>
        </main>
      </div>
    </div>
  );
}
