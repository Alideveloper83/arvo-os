import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { KNOWLEDGE_TYPES, type KnowledgeDraft, type KnowledgeItem, type KnowledgeType } from "../types/knowledge.types";
import { parseTags, typeMeta } from "../utils/format";

const contentLabel: Record<KnowledgeType, string> = {
  NOTE: "Content",
  DOCUMENT: "Content",
  RESEARCH: "Findings",
  DECISION: "Decision",
  LINK: "Content",
};

const sourceLabel: Record<KnowledgeType, string> = {
  LINK: "URL",
  RESEARCH: "Source",
  DOCUMENT: "Source",
  NOTE: "Source",
  DECISION: "Source",
};

const descriptionLabel: Record<KnowledgeType, string> = {
  DECISION: "Context / reason",
  LINK: "Description",
  NOTE: "Summary",
  DOCUMENT: "Summary",
  RESEARCH: "Summary",
};

const typeHint: Record<KnowledgeType, string> = {
  NOTE: "Quick project information",
  DOCUMENT: "Project docs",
  RESEARCH: "Findings",
  DECISION: "Record a decision",
  LINK: "External reference",
};

/** Create/edit dialog. Field set adapts to the selected type; title is the only hard requirement. */
export function KnowledgeDialog({ open, item, projectId, onSubmit, onDelete, onOpenChange }: {
  open: boolean;
  /** null → create mode. */
  item: KnowledgeItem | null;
  projectId: string;
  onSubmit: (draft: KnowledgeDraft) => void;
  onDelete: (id: string) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [type, setType] = useState<KnowledgeType>("NOTE");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [source, setSource] = useState("");
  const [tags, setTags] = useState("");
  const [step, setStep] = useState<"pick" | "form">("form");

  useEffect(() => {
    if (!open) return;
    setType(item?.type ?? "NOTE");
    setTitle(item?.title ?? "");
    setDescription(item?.description ?? "");
    setContent(item?.content ?? "");
    setSource(item?.source ?? "");
    setTags(item?.tags.join(", ") ?? "");
    setStep(item ? "form" : "pick");
  }, [open, item]);

  const showContent = type !== "LINK";
  const showSource = type === "LINK" || type === "RESEARCH" || type === "DOCUMENT";
  const picking = !item && step === "pick";

  const submit = () => {
    if (!title.trim()) return;
    onSubmit({
      projectId,
      type,
      title,
      description,
      content: showContent ? content : "",
      source: showSource ? source : undefined,
      tags: parseTags(tags),
      pinned: item?.pinned ?? false,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">{item ? "Edit Knowledge" : "Add Knowledge"}</DialogTitle>
          <DialogDescription className="sr-only">Knowledge item details</DialogDescription>
        </DialogHeader>
        {picking ? (
          <div className="space-y-2 pt-0.5">
            <p className="text-[11px] text-muted-foreground">What are you adding?</p>
            <div className="grid grid-cols-2 gap-1.5">
              {KNOWLEDGE_TYPES.map((t, i) => {
                const { Icon, accent } = typeMeta[t];
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => { setType(t); setStep("form"); }}
                    className={`flex items-center gap-2.5 rounded-md border border-border bg-card p-2.5 text-left transition-colors duration-150 hover:border-primary/40 hover:bg-accent/30 ${
                      i === KNOWLEDGE_TYPES.length - 1 ? "col-span-2" : ""
                    }`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-accent/60">
                      <Icon className={`h-3 w-3 ${accent}`} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium">{typeMeta[t].label}</span>
                      <span className="block truncate text-[10.5px] leading-snug text-muted-foreground">{typeHint[t]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {!item && (
              <button
                type="button"
                className="-ml-1 flex items-center gap-0.5 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground"
                onClick={() => setStep("pick")}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Back
              </button>
            )}
            <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as KnowledgeType)}>
              <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {KNOWLEDGE_TYPES.map((t) => <SelectItem key={t} value={t}>{typeMeta[t].label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="knowledge-title" className="text-xs">Title</Label>
            <Input id="knowledge-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={type === "LINK" ? "Design workspace (Figma)" : "What is this about?"} className="h-8 text-sm" />
          </div>
          {showSource && (
            <div className="space-y-1.5">
              <Label htmlFor="knowledge-source" className="text-xs">
                {sourceLabel[type]} <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="knowledge-source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder={type === "LINK" ? "https://…" : "Where it came from"}
                className="h-8 text-sm"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="knowledge-desc" className="text-xs">
              {descriptionLabel[type]} <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea id="knowledge-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="One line shown on the card." className="text-sm" />
          </div>
          {showContent && (
            <div className="space-y-1.5">
              <Label htmlFor="knowledge-content" className="text-xs">{contentLabel[type]}</Label>
              <Textarea
                id="knowledge-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={5}
                placeholder={type === "DECISION" ? "We decided to…" : "Details worth keeping…"}
                className="text-sm"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="knowledge-tags" className="text-xs">
              Tags <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input id="knowledge-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="design, auth" className="h-8 text-sm" />
          </div>
        </div>
        <DialogFooter className="mt-2 gap-2 border-t border-border/60 pt-4 sm:justify-between">
          {item ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onDelete(item.id)}
            >
              Delete
            </Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button size="sm" onClick={submit} disabled={!title.trim()}>
              {item ? "Save" : "Add"}
            </Button>
          </div>
        </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
