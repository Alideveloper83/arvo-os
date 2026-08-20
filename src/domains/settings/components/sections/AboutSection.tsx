import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { SectionHeader } from "../SectionHeader";

export function AboutSection() {
  const [openChangelog, setOpenChangelog] = useState(false);
  const [openLicenses, setOpenLicenses] = useState(false);
  return (
    <div className="space-y-3">
      <SectionHeader title="About" description="Arvo — Personal AI Operating System." />
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Arvo</p>
            <p className="text-[11px] text-muted-foreground">Version 1.0.0 · Build {new Date().getFullYear()}.07</p>
          </div>
          <Badge variant="secondary" className="text-[10px]">Alpha</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setOpenChangelog((v) => !v)}>
            {openChangelog ? "Hide changelog" : "View changelog"}
          </Button>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setOpenLicenses((v) => !v)}>
            {openLicenses ? "Hide licenses" : "View licenses"}
          </Button>
        </div>
        {openChangelog && (
          <div className="mt-2 rounded-md bg-muted/40 border border-border p-3 text-[11.5px] leading-relaxed">
            <p className="font-medium">v1.0.0 — Alpha</p>
            <ul className="mt-1 list-disc pl-4 text-muted-foreground space-y-0.5">
              <li>Command Palette v2</li>
              <li>Builder workspace</li>
              <li>Right-click context menus</li>
              <li>Full settings persistence</li>
            </ul>
          </div>
        )}
        {openLicenses && (
          <div className="mt-2 rounded-md bg-muted/40 border border-border p-3 text-[11px] font-mono text-muted-foreground leading-relaxed">
            React · TanStack Router · Tailwind · shadcn/ui · lucide · sonner · cmdk — MIT
          </div>
        )}
      </div>
    </div>
  );
}
