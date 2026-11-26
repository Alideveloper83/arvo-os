import { Pin, PinOff } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/shared/ui/sheet";
import type { KnowledgeItem } from "../types/knowledge.types";
import { formatStamp, timeAgo, typeMeta } from "../utils/format";
import { DetailSection } from "@/shared/components/detail-section";

/** Read-only knowledge reader. All mutations delegate to the board ops. */
export function KnowledgeDetailSheet({
  item,
  related,
  onOpenRelated,
  onClose,
  onEdit,
  onTogglePin,
  onDelete,
}: {
  item: KnowledgeItem | null;
  /** Same-project items sharing tags/type, computed by the caller. */
  related: KnowledgeItem[];
  onOpenRelated: (item: KnowledgeItem) => void;
  onClose: () => void;
  onEdit: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
}) {
  const { label, Icon, accent } = typeMeta[item?.type ?? "NOTE"];
  const isUrl = !!item?.source && /^https?:\/\//i.test(item.source);
  const contentLabel =
    item?.type === "DECISION" ? "Decision" : item?.type === "RESEARCH" ? "Findings" : "Content";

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
                <span>Updated {timeAgo(item.updatedAt)}</span>
                {item.pinned && (
                  <>
                    <span aria-hidden="true" className="text-border">
                      ·
                    </span>
                    <span className="flex items-center gap-1">
                      <Pin
                        className="h-2.5 w-2.5 fill-primary/70 text-primary/80"
                        aria-hidden="true"
                      />{" "}
                      Pinned
                    </span>
                  </>
                )}
                {item.source && !isUrl && (
                  <>
                    <span aria-hidden="true" className="text-border">
                      ·
                    </span>
                    <span className="max-w-[180px] truncate">from {item.source}</span>
                  </>
                )}
                {isUrl && (
                  <>
                    <span aria-hidden="true" className="text-border">
                      ·
                    </span>
                    <span>external reference</span>
                  </>
                )}
              </div>
              <button
                type="button"
                aria-label={item.pinned ? "Unpin knowledge" : "Pin knowledge"}
                onClick={onTogglePin}
                className={`absolute right-4 top-4 rounded p-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 ${item.pinned ? "text-primary/80" : "text-muted-foreground hover:text-foreground"}`}
              >
                {item.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {item.description && (
                <p className="text-[13px] leading-relaxed break-words text-muted-foreground">
                  {item.description}
                </p>
              )}

              <DetailSection label={contentLabel}>
                <p className="text-[13.5px] leading-[1.65] whitespace-pre-line break-words text-foreground/90">
                  {item.content || (
                    <span className="text-muted-foreground">Nothing recorded yet.</span>
                  )}
                </p>
              </DetailSection>

              {item.source && (
                <DetailSection label={isUrl ? "URL" : "Source"}>
                  {isUrl ? (
                    <a
                      href={item.source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-sm break-words text-primary underline-offset-2 hover:underline"
                    >
                      {item.source}
                    </a>
                  ) : (
                    <p className="text-sm break-words text-foreground/90">{item.source}</p>
                  )}
                </DetailSection>
              )}

              {related.length > 0 && (
                <DetailSection label="Related knowledge">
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

              <div className="space-y-1 border-t border-border/50 pt-4 text-[11px] text-muted-foreground">
                <p>Created {formatStamp(item.createdAt)}</p>
                <p>Updated {formatStamp(item.updatedAt)}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-5 py-3">
              <Button size="sm" variant="outline" className="h-8" onClick={onEdit}>
                Edit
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
        <SheetDescription className="sr-only">Knowledge item details</SheetDescription>
      </SheetContent>
    </Sheet>
  );
}
