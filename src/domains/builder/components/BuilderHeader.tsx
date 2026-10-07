import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Separator } from "@/shared/ui/separator";
import { Label } from "@/shared/ui/label";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { PageHeader } from "@/shared/components/page-header";
import { cn } from "@/shared/utils/cn";
import { Hammer, Play, Pause, Download, Plus, Sparkles, Loader2 } from "lucide-react";
import type { BuilderState } from "../hooks/useBuilderState";
import type { useBuilderActions } from "../hooks/useBuilderActions";

export function Kpi({ label, value, sub, accent, tone }: { label: string; value: string; sub?: string; accent?: boolean; tone?: "success" }) {
  return (
    <div className={cn("bg-card p-3 min-w-[110px]", accent && "bg-gradient-to-br from-primary/10 to-transparent")}>
      <p className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={cn(
        "mt-1 text-[17px] font-semibold tracking-tight tabular-nums",
        accent && "text-primary",
        tone === "success" && "text-success",
      )}>{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

function ExportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [format, setFormat] = useState("md");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export build</DialogTitle>
          <DialogDescription>Download the full build state — artifacts, decisions, and activity.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Format</Label>
            <Select value={format} onValueChange={setFormat}>
              <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="md">Markdown bundle (.zip)</SelectItem>
                <SelectItem value="pdf">PDF report</SelectItem>
                <SelectItem value="json">JSON snapshot</SelectItem>
                <SelectItem value="notion">Send to Notion</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" onClick={() => { onOpenChange(false); toast.success(`Export queued as ${format.toUpperCase()}`); }}>
            <Download className="h-3 w-3 mr-1.5" /> Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewBuildDialog({ open, onOpenChange, onCreate }: { open: boolean; onOpenChange: (v: boolean) => void; onCreate: (name: string) => void }) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) { setName(""); setGoal(""); } }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Start a new build</DialogTitle>
          <DialogDescription>Give Arvo a scope and it'll set up the pipeline.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="bn" className="text-xs">Build name</Label>
            <Input id="bn" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Habit Tracker MVP" className="h-9 text-xs" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bg" className="text-xs">Primary goal</Label>
            <Textarea id="bg" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Ship a working MVP in 2 weeks with auth and streaks." className="min-h-[80px] text-xs" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" disabled={!name.trim()} onClick={() => { onCreate(name.trim() || "Untitled build"); onOpenChange(false); setName(""); setGoal(""); }}>
            <Sparkles className="h-3 w-3 mr-1.5" /> Start build
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BuilderHeader({ state, actions }: { state: BuilderState; actions: ReturnType<typeof useBuilderActions> }) {
  const {
    paused, agentsActive, agentsTotal, realProject,
    exportOpen, setExportOpen, newBuildOpen, setNewBuildOpen, orchestrating,
    current, stagesState, active, overall, overallHealth,
  } = state;
  const { togglePause, orchestrate, createBuild } = actions;

  return (
    <>
      <PageHeader
        title="Forge"
        description="Mission control · from idea to production"
        actions={
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="h-7 gap-1.5 pl-2 pr-2.5 text-[10px] font-mono" title="Real agents active on this scope (Agent Center)">
              <span className="relative flex h-1.5 w-1.5">
                {agentsActive > 0 && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-70 motion-reduce:animate-none" />}
                <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", agentsActive > 0 ? "bg-success" : "bg-muted-foreground/50")} />
              </span>
              {agentsActive === 0 ? "No agents active" : `${agentsActive} agent${agentsActive === 1 ? "" : "s"} active`}
            </Badge>
            <Separator orientation="vertical" className="h-5 mx-1" />
            <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs" onClick={togglePause}>
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? "Resume" : "Pause"}
            </Button>
            <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs" onClick={() => setExportOpen(true)}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => setNewBuildOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Build
            </Button>
            <Button size="sm" className="h-8 gap-1.5 text-xs bg-gradient-to-br from-primary to-primary/70" onClick={orchestrate} disabled={orchestrating}>
              {orchestrating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Orchestrate
            </Button>
          </div>
        }
      />

      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 pt-5">
        <section className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/[0.06] p-5">
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="relative flex items-start justify-between gap-6 flex-wrap">
          <div className="min-w-0 max-w-2xl">
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
              <Hammer className="h-3 w-3" /> {realProject ? "Project forge" : "Sample build"}
            </div>
            <h1 className="mt-2 text-[22px] font-semibold tracking-tight leading-tight">
              {realProject?.name ?? "GPA Calculator for Nigerian Universities"}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
              {realProject?.description ??
                "A mobile-first web app that calculates CGPA across the WAEC / 4-point / 5-point grading scales used by NG universities, with semester history and PDF export."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-px rounded-xl overflow-hidden bg-border/60 sm:grid-cols-4 sm:w-[440px]">
            <Kpi label="Completion" value={`${overall}%`} sub="demo pipeline" accent />
            <Kpi label="Stage" value={current.name} sub={`${stagesState.findIndex(s => s.id === active) + 1}/${stagesState.length}`} />
            <Kpi label="Health" value={`${overallHealth}%`} tone="success" sub="demo signal" />
            <Kpi label="Agents" value={`${agentsActive}/${agentsTotal}`} sub={realProject ? "on this project" : "in workspace"} />
          </div>
        </div>

        <div className="relative mt-5">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1.5">
            <span>Demo pipeline progress</span>
            <span>{overall}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted/60 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary via-primary/80 to-primary/40 rounded-full transition-all motion-reduce:transition-none" style={{ width: `${overall}%` }} />
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">
            Pipeline stages, health and quick actions are illustrative — ArVO doesn't execute builds yet. Agent counts and activity come from real workspace state.
          </p>
        </div>
        </section>
      </div>

      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} />
      <NewBuildDialog open={newBuildOpen} onOpenChange={setNewBuildOpen} onCreate={createBuild} />
    </>
  );
}
