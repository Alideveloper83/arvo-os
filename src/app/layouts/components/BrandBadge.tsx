import { Badge } from "@/shared/ui/badge";

export function BrandBadge() {
  return (
    <div className="flex items-center gap-2 px-1">
      <div className="grid h-5 w-5 place-items-center rounded-md bg-gradient-to-br from-primary to-primary/50">
        <span className="text-[10px] font-bold text-primary-foreground">A</span>
      </div>
      <span className="text-xs font-semibold tracking-tight hidden sm:inline">Arvo</span>
      <Badge variant="secondary" className="h-4 px-1 text-[9px] font-mono hidden sm:inline-flex">OS</Badge>
    </div>
  );
}
