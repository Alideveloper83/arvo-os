import { Sparkles } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Label } from "@/shared/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/shared/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/shared/ui/select";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Slider } from "@/shared/ui/slider";
import { useState } from "react";
import { toast } from "sonner";
import type { Project, ProjectVisibility } from "../types/project.types";
import { writeFailureMessage, type WriteResult } from "../state/project-registry";
import { PROJECT_ICONS } from "../data/project-icons";

const templates = [
  { id: "blank", label: "Blank", desc: "Start from scratch" },
  { id: "saas", label: "SaaS product", desc: "PRD, roadmap, landing" },
  { id: "research", label: "Research", desc: "Sources, notes, synthesis" },
  { id: "launch", label: "Launch plan", desc: "Checklist, comms, assets" },
];

export function NewProjectDialog({
  open, onOpenChange, onCreate,
}: { open: boolean; onOpenChange: (v: boolean) => void; onCreate: (p: Project) => Promise<WriteResult> }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [goal, setGoal] = useState("");
  const [category, setCategory] = useState("product");
  const [visibility, setVisibility] = useState("private");
  const [icon, setIcon] = useState("🚀");
  const [template, setTemplate] = useState("blank");
  const [aiLevel, setAiLevel] = useState([3]);
  const [errors, setErrors] = useState<{ name?: string }>({});
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setName(""); setDescription(""); setGoal(""); setCategory("product");
    setVisibility("private"); setIcon("🚀"); setTemplate("blank"); setAiLevel([3]); setErrors({});
  };

  const aiLabels = ["Off", "Suggest", "Assist", "Co-pilot", "Autonomous"];
  const estSetup = template === "blank" ? "30s" : template === "saas" ? "3 min" : "1–2 min";

  const submit = async () => {
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = "Project name is required";
    else if (name.trim().length < 2) errs.name = "Must be at least 2 characters";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const project: Project = {
      id: crypto.randomUUID(),
      name: name.trim(),
      description: description.trim() || goal.trim() || "No description yet.",
      progress: 0,
      status: "planning",
      health: "healthy",
      updatedAt: "just now",
      lastOpened: "just now",
      lastAiActivity: aiLevel[0] > 1 ? "Arvo is preparing your workspace…" : "—",
      aiActive: aiLevel[0] >= 3,
      icon,
      category,
      visibility: visibility as ProjectVisibility,
      createdAt: new Date().toISOString(),
      velocity: 0,
      stage: "Discovery",
      currentTask: "Define scope",
      resumeAction: "Continue setup",
    };
    setBusy(true);
    const result = await onCreate(project);
    setBusy(false);
    if (!result.ok) {
      toast.error(writeFailureMessage(result.reason));
      return;
    }
    toast.success(`Created ${project.name}`);
    onOpenChange(false);
    reset();
  };

  const categoryLabel = { product: "Product", research: "Research", content: "Content", personal: "Personal" }[category] ?? category;
  const visibilityLabel = { private: "Private", workspace: "Workspace", public: "Public" }[visibility] ?? visibility;

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-2xl p-0 gap-0 overflow-hidden">
        <div className="relative border-b border-border bg-gradient-to-b from-primary/10 to-transparent px-6 pt-5 pb-4">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-primary/25 to-primary/5 border border-primary/20 text-lg">
              {icon}
            </div>
            <div className="flex-1 min-w-0">
              <DialogHeader className="space-y-1">
                <DialogTitle className="text-base font-semibold">Create a new project</DialogTitle>
              </DialogHeader>
              <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-primary" />
                Arvo will set this up for you · est. {estSetup}
              </p>
            </div>
          </div>
        </div>

        <div className="max-h-[62vh] overflow-y-auto px-6 py-5">
          <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            {/* Left column — live preview + the two basics */}
            <div className="space-y-4 min-w-0">
              <div className="space-y-1.5">
                <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Preview</Label>
                <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-lg">
                      {icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {name.trim() || "Untitled project"}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {description.trim() || goal.trim() || "No description yet."}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-medium text-primary">{categoryLabel}</span>
                    <span className="rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground">{visibilityLabel}</span>
                    <span className="rounded-md px-1.5 py-0.5 font-mono text-muted-foreground/80 flex items-center gap-1">
                      <Sparkles className={`h-2.5 w-2.5 ${aiLevel[0] >= 3 ? "text-primary" : "opacity-40"}`} />
                      AI · {aiLabels[aiLevel[0]]}
                    </span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-muted">
                    <div className="h-full w-0 rounded-full bg-primary" />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                  Project name <span className="text-destructive normal-case">*</span>
                </Label>
                <Input
                  id="name" value={name}
                  onChange={(e) => { setName(e.target.value); if (errors.name) setErrors({}); }}
                  placeholder="e.g. Personal workspace"
                  className="h-9" autoFocus
                />
                {errors.name && <p className="text-[11px] text-destructive">{errors.name}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="desc" className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">What are you building?</Label>
                <Textarea
                  id="desc" value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="A finance tracker for undergrads that connects Venmo and debit cards…"
                  className="min-h-[72px] text-xs resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal" className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Primary goal</Label>
                <Input
                  id="goal" value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="Ship an MVP in 2 weeks"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Right column — setup choices */}
            <div className="space-y-4 min-w-0">
              <div className="space-y-1.5">
                <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Suggested starter</Label>
                <RadioGroup value={template} onValueChange={setTemplate} className="grid gap-1.5">
                  {templates.map((t) => (
                    <Label
                      key={t.id}
                      htmlFor={`t-${t.id}`}
                      className={`flex items-start gap-2 rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                        template === t.id ? "border-primary/50 bg-primary/5" : "border-border hover:border-border/80"
                      }`}
                    >
                      <RadioGroupItem id={`t-${t.id}`} value={t.id} className="mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium leading-tight">{t.label}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{t.desc}</p>
                      </div>
                    </Label>
                  ))}
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">AI assistance</Label>
                  <span className="text-[11px] text-primary font-medium">{aiLabels[aiLevel[0]]}</span>
                </div>
                <Slider min={0} max={4} step={1} value={aiLevel} onValueChange={setAiLevel} />
                <div className="flex justify-between text-[9.5px] text-muted-foreground/70 font-mono">
                  <span>Off</span><span>Suggest</span><span>Assist</span><span>Co-pilot</span><span>Auto</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Icon</Label>
                <div
                  role="radiogroup"
                  aria-label="Project icon"
                  className="grid grid-cols-6 gap-1.5 rounded-xl border border-border bg-muted/30 p-2"
                >
                  {PROJECT_ICONS.map((i) => (
                    <button
                      key={i}
                      type="button"
                      role="radio"
                      aria-checked={icon === i}
                      title={i}
                      onClick={() => setIcon(i)}
                      className={`grid h-9 w-9 place-items-center rounded-lg text-base transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        icon === i
                          ? "bg-card shadow-sm ring-2 ring-primary scale-105"
                          : "hover:bg-accent"
                      }`}
                    >{i}</button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="product">Product</SelectItem>
                      <SelectItem value="research">Research</SelectItem>
                      <SelectItem value="content">Content</SelectItem>
                      <SelectItem value="personal">Personal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Visibility</Label>
                  <Select value={visibility} onValueChange={setVisibility}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="private">Private</SelectItem>
                      <SelectItem value="workspace">Workspace</SelectItem>
                      <SelectItem value="public">Public</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="px-6 py-3 border-t border-border bg-muted/20">
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" className="gap-1.5" disabled={busy} onClick={submit}>
            <Sparkles className="h-3 w-3" /> Create with Arvo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
