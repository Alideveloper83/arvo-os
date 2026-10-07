import { useEffect, useState } from "react";
import { CalendarDays, ChevronLeft } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/shared/ui/popover";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import {
  MEMORY_CONFIDENCES, MEMORY_IMPORTANCES, MEMORY_TYPES,
  type MemoryConfidence,
  type MemoryDraft,
  type MemoryImportance,
  type MemoryItem,
  type MemoryType,
} from "../types/memory.types";
import {
  confidenceMeta, dateShort, fromISODate, importanceMeta, parseTags, toISODate, typeMeta,
} from "../utils/format";

const placeholder: Record<MemoryType, string> = {
  FACT: "This project uses…",
  PREFERENCE: "Always…/Never…",
  DECISION: "We chose… because…",
  CONTEXT: "The project is…",
  LESSON: "Last time we learned that…",
};

/** Create/edit dialog. Create starts on a compact type picker; edit opens the form directly. */
export function MemoryDialog({ open, item, projectId, onSubmit, onDelete, onOpenChange }: {
  open: boolean;
  /** null → create mode. */
  item: MemoryItem | null;
  projectId: string;
  onSubmit: (draft: MemoryDraft) => void;
  onDelete: (id: string) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [type, setType] = useState<MemoryType>("FACT");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [importance, setImportance] = useState<MemoryImportance>("MEDIUM");
  const [confidence, setConfidence] = useState<MemoryConfidence>("MEDIUM");
  const [reviewDate, setReviewDate] = useState("");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [tags, setTags] = useState("");
  const [step, setStep] = useState<"pick" | "form">("form");

  useEffect(() => {
    if (!open) return;
    setType(item?.type ?? "FACT");
    setTitle(item?.title ?? "");
    setContent(item?.content ?? "");
    setImportance(item?.importance ?? "MEDIUM");
    setConfidence(item?.confidence ?? "MEDIUM");
    setReviewDate(item?.reviewAfter ?? "");
    setReviewOpen(false);
    setPinned(item?.pinned ?? false);
    setTags(item?.tags.join(", ") ?? "");
    setStep(item ? "form" : "pick");
  }, [open, item]);

  const picking = !item && step === "pick";
  const valid = title.trim() !== "" && content.trim() !== "";

  const submit = () => {
    if (!valid) return;
    onSubmit({
      projectId,
      type,
      title,
      content,
      importance,
      confidence,
      pinned,
      tags: parseTags(tags),
      reviewAfter: reviewDate || undefined,
      source: item?.source ?? "USER",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">{item ? "Edit Memory" : "Add Memory"}</DialogTitle>
          <DialogDescription className="sr-only">Memory details</DialogDescription>
        </DialogHeader>
        {picking ? (
          <div className="space-y-2 pt-0.5">
            <p className="text-[11px] text-muted-foreground">What should ArVO remember?</p>
            <div className="grid grid-cols-2 gap-1.5">
              {MEMORY_TYPES.map((t, i) => {
                const { Icon, accent } = typeMeta[t];
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => { setType(t); setStep("form"); }}
                    className={`flex items-center gap-2.5 rounded-md border border-border bg-card p-2.5 text-left transition-colors duration-150 hover:border-primary/40 hover:bg-accent/30 ${
                      i === MEMORY_TYPES.length - 1 ? "col-span-2" : ""
                    }`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-accent/60">
                      <Icon className={`h-3 w-3 ${accent}`} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium">{typeMeta[t].label}</span>
                      <span className="block truncate text-[10.5px] leading-snug text-muted-foreground">{typeMeta[t].hint}</span>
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
                <Select value={type} onValueChange={(v) => setType(v as MemoryType)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MEMORY_TYPES.map((t) => <SelectItem key={t} value={t}>{typeMeta[t].label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="memory-title" className="text-xs">Title</Label>
                <Input
                  id="memory-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What should be remembered?"
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="memory-content" className="text-xs">Content</Label>
                <Textarea
                  id="memory-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={5}
                  placeholder={placeholder[type]}
                  className="text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Importance</Label>
                <div className="flex gap-1" role="group" aria-label="Importance">
                  {MEMORY_IMPORTANCES.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={importance === level}
                      onClick={() => setImportance(level)}
                      className={`h-8 flex-1 rounded-md border text-xs transition-colors duration-150 ${
                        importance === level
                          ? "border-primary/50 bg-accent text-foreground"
                          : "border-border bg-card text-muted-foreground hover:bg-accent/40 hover:text-foreground"
                      }`}
                    >
                      {importanceMeta[level].label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Confidence</Label>
                <div className="flex gap-1" role="group" aria-label="Confidence">
                  {MEMORY_CONFIDENCES.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={confidence === level}
                      onClick={() => setConfidence(level)}
                      className={`h-8 flex-1 rounded-md border text-xs transition-colors duration-150 ${
                        confidence === level
                          ? "border-primary/50 bg-accent text-foreground"
                          : "border-border bg-card text-muted-foreground hover:bg-accent/40 hover:text-foreground"
                      }`}
                    >
                      {confidenceMeta[level].label.replace(" confidence", "")}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">
                  Review date <span className="font-normal text-muted-foreground">(optional — ArVO will flag it for confirmation)</span>
                </Label>
                <Popover open={reviewOpen} onOpenChange={setReviewOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className={`h-8 w-full justify-start text-sm font-normal ${reviewDate ? "" : "text-muted-foreground"}`}
                    >
                      <CalendarDays className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                      {reviewDate ? dateShort(reviewDate) : "No review date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-auto p-0">
                    <Calendar
                      mode="single"
                      className="rounded-md"
                      selected={reviewDate ? fromISODate(reviewDate) ?? undefined : undefined}
                      defaultMonth={reviewDate ? fromISODate(reviewDate) ?? undefined : new Date()}
                      numberOfMonths={1}
                      onSelect={(day) => {
                        if (!day) return;
                        setReviewDate(toISODate(day));
                        setReviewOpen(false);
                      }}
                    />
                    <div className="flex items-center gap-1 border-t border-border/60 p-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => { setReviewDate(""); setReviewOpen(false); }}
                      >
                        Clear
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="memory-tags" className="text-xs">
                  Tags <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input id="memory-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="auth, architecture" className="h-8 text-sm" />
              </div>
              <label className="flex cursor-pointer items-center gap-2 pt-0.5">
                <Checkbox
                  checked={pinned}
                  onCheckedChange={(v) => setPinned(v === true)}
                  aria-label="Pin this memory"
                  className="h-4 w-4"
                />
                <span className="text-xs text-muted-foreground">Pin to Important Memories</span>
              </label>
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
                <Button size="sm" onClick={submit} disabled={!valid}>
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
