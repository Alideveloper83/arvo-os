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
import type { Project } from "../types/project.types";

const icons = ["🚀", "✨", "📦", "🧠", "💡", "🎯", "📚", "💸", "🛠️", "🌱", "🎨", "🔮"];
const templates = [
  { id: "blank", label: "Blank", desc: "Start from scratch" },
  { id: "saas", label: "SaaS product", desc: "PRD, roadmap, landing" },
  { id: "research", label: "Research", desc: "Sources, notes, synthesis" },
  { id: "launch", label: "Launch plan", desc: "Checklist, comms, assets" },
];

export function NewProjectDialog({
  open, onOpenChange, onCreate,
}: { open: boolean; onOpenChange: (v: boolean) => void; onCreate: (p: Project) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [goal, setGoal] = useState("");
  const [category, setCategory] = useState("product");
  const [visibility, setVisibility] = useState("private");
  const [icon, setIcon] = useState("🚀");
  const [template, setTemplate] = useState("blank");
  const [aiLevel, setAiLevel] = useState([3]);
  const [errors, setErrors] = useState<{ name?: string }>({});

  const reset = () => {
    setName(""); setDescription(""); setGoal(""); setCategory("product");
    setVisibility("private"); setIcon("🚀"); setTemplate("blank"); setAiLevel([3]); setErrors({});
  };

  const aiLabels = ["Off", "Suggest", "Assist", "Co-pilot", "Autonomous"];
  const estSetup = template === "blank" ? "30s" : template === "saas" ? "3 min" : "1–2 min";

  const submit = () => {
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = "Project name is required";
    else if (name.trim().length < 2) errs.name = "Must be at least 2 characters";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const project: Project = {
      id: `p-${Date.now()}`,
      name: name.trim(),
      description: description.trim() || goal.trim() || "No description yet.",
      progress: 0,
      status: "planning",
      health: "healthy",
      updatedAt: "just now",
      lastOpened: "just now",
      lastAiActivity: aiLevel[0] > 1 ? "Arvo is preparing your workspace…" : "—",
      aiActive: aiLevel[0] >= 3,
      tasks: { total: 0, done: 0 },
      icon,
      category,
      velocity: 0,
      stage: "Discovery",
      currentTask: "Define scope",
      resumeAction: "Continue setup",
    };
    onCreate(project);
    toast.success(`Created ${project.name}`);
    onOpenChange(false);
    reset();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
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

        <div className="max-h-[60vh] overflow-y-auto px-6 py-5 space-y-5">
          <div className="space-y-1.5">
            <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Icon</Label>
            <div className="flex flex-wrap gap-1">
              {icons.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIcon(i)}
                  className={`h-8 w-8 rounded-md grid place-items-center text-base transition-all ${
                    icon === i ? "bg-primary/15 ring-1 ring-primary" : "bg-muted hover:bg-accent"
                  }`}
                >{i}</button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
              Project name <span className="text-destructive normal-case">*</span>
            </Label>
            <Input
              id="name" value={name}
              onChange={(e) => { setName(e.target.value); if (errors.name) setErrors({}); }}
              placeholder="e.g. Student Budget Tracker"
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
              className="min-h-[64px] text-xs resize-none"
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
            <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Suggested starter</Label>
            <RadioGroup value={template} onValueChange={setTemplate} className="grid grid-cols-2 gap-1.5">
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

        <DialogFooter className="px-6 py-3 border-t border-border bg-muted/20">
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" className="gap-1.5" onClick={submit}>
            <Sparkles className="h-3 w-3" /> Create with Arvo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
