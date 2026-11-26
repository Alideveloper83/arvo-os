import { ArchiveRestore, Check, Pin, PinOff } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/shared/ui/sheet";
import { needsReview } from "../state/memory-store";
import type { MemoryItem } from "../types/memory.types";
import {
  confidenceMeta,
  dateShort,
  daysSince,
  formatStamp,
  importanceMeta,
  sourceLabel,
  statusMeta,
  timeAgo,
  typeMeta,
  whyItMatters,
} from "../utils/format";
import { DetailSection } from "@/shared/components/detail-section";
import { DetailRow } from "@/shared/components/detail-row";

/** Memory reader drawer — content, deterministic context, lifecycle, and actions. */
export function MemoryDetailSheet({
  item,
  related,
  onOpenRelated,
  onClose,
  onEdit,
  onTogglePin,
  onConfirm,
  onArchive,
  onRestore,
  onDelete,
}: {
  item: MemoryItem | null;
  /** Same-project non-archived memories sharing tags or type, computed by the caller. */
  related: MemoryItem[];
  onOpenRelated: (item: MemoryItem) => void;
  onClose: () => void;
  onEdit: () => void;
  onTogglePin: () => void;
  onConfirm: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}) {
  const { label, Icon, accent } = typeMeta[item?.type ?? "FACT"];
  const tone = importanceMeta[item?.importance ?? "MEDIUM"];
  const status = statusMeta[item?.status ?? "ACTIVE"];
  const review = item !== null && needsReview(item);
  const archived = item?.status === "ARCHIVED";

  return (
    <Sheet
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-l border-border p-0 sm:max-w-[420px] lg:max-w-[460px]"
      >
        {item && (
          <>
            <div className="relative shrink-0 border-b border-border/60 px-5 pb-4 pt-5">
              <p
                className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${accent}`}
              >
                <Icon className="h-3 w-3" aria-hidden="true" />
                {label}
              </p>
              <SheetTitle className="mt-1.5 max-w-[85%] font-display text-[17px] leading-snug font-semibold break-words">
                {item.title}
              </SheetTitle>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} aria-hidden="true" />
                  {tone.label}
                </span>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span className={status.className}>{status.label}</span>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span>Updated {timeAgo(item.updatedAt)}</span>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span>{sourceLabel[item.source]}</span>
              </div>
              <button
                type="button"
                aria-label={item.pinned ? "Unpin memory" : "Pin memory"}
                onClick={onTogglePin}
                className={`absolute right-4 top-4 rounded p-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 ${item.pinned ? "text-primary/80" : "text-muted-foreground hover:text-foreground"}`}
              >
                {item.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {review && (
                <div className="rounded-md border border-primary/25 bg-primary/[0.06] px-3.5 py-3">
                  <p className="text-xs leading-relaxed text-foreground/90">
                    This memory may need confirmation.
                    {item.lastConfirmedAt && (
                      <span className="text-muted-foreground">
                        {" "}
                        Last confirmed {daysSince(item.lastConfirmedAt)} days ago.
                      </span>
                    )}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2.5 h-7 gap-1.5 text-xs"
                    onClick={onConfirm}
                  >
                    <Check className="h-3 w-3" aria-hidden="true" /> Confirm
                  </Button>
                </div>
              )}

              <DetailSection label="Content">
                <p className="text-[13.5px] leading-[1.65] whitespace-pre-line break-words text-foreground/90">
                  {item.content || (
                    <span className="text-muted-foreground">Nothing recorded yet.</span>
                  )}
                </p>
              </DetailSection>

              {!archived && (
                <DetailSection label="Why it matters">
                  <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                    {whyItMatters[item.type]}
                  </p>
                </DetailSection>
              )}

              <DetailSection label="Memory details">
                <div className="space-y-0.5">
                  <DetailRow label="Confidence" value={confidenceMeta[item.confidence].label} />
                  <DetailRow label="Source" value={sourceLabel[item.source]} />
                  <DetailRow
                    label="Last confirmed"
                    value={item.lastConfirmedAt ? dateShort(item.lastConfirmedAt) : "Never"}
                  />
                  {item.reviewAfter && (
                    <DetailRow label="Review after" value={dateShort(item.reviewAfter)} />
                  )}
                </div>
              </DetailSection>

              {related.length > 0 && (
                <DetailSection label="Related memory">
                  <ul className="space-y-0.5">
                    {related.map((r) => {
                      const { Icon: RIcon, label: RLabel, accent: RAccent } = typeMeta[r.type];
                      return (
                        <li key={r.id}>
                          <button
                            type="button"
                            onClick={() => onOpenRelated(r)}
                            className="flex w-full min-w-0 items-center gap-2.5 rounded-md px-1.5 py-1.5 text-left text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 hover:bg-accent/50"
                          >
                            <RIcon className={`h-3 w-3 shrink-0 ${RAccent}`} aria-hidden="true" />
                            <span className="line-clamp-1 min-w-0 flex-1 break-words">
                              {r.title}
                            </span>
                            <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                              {RLabel}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </DetailSection>
              )}

              {item.tags.length > 0 && (
                <DetailSection label="Tags">
                  <div className="flex flex-wrap gap-1">
                    {item.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded bg-accent/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </DetailSection>
              )}

              <div className="space-y-1 border-t border-border/60 pt-3.5 text-[11px] text-muted-foreground">
                <p>Created {formatStamp(item.createdAt)}</p>
                <p>Updated {formatStamp(item.updatedAt)}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-5 py-3">
              {archived ? (
                <>
                  <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={onRestore}>
                    <ArchiveRestore className="h-3.5 w-3.5" /> Restore
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
                    onClick={onDelete}
                  >
                    Delete
                  </Button>
                </>
              ) : (
                <>
                  <Button size="sm" variant="outline" className="h-8" onClick={onEdit}>
                    Edit
                  </Button>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-muted-foreground"
                      onClick={onArchive}
                    >
                      Archive
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
                      onClick={onDelete}
                    >
                      Delete
                    </Button>
                  </div>
                </>
              )}
            </div>
          </>
        )}
        <SheetDescription className="sr-only">Memory details</SheetDescription>
      </SheetContent>
    </Sheet>
  );
}
