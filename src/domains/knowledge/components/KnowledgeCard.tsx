import { MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { KnowledgeItem } from "../types/knowledge.types";
import { timeAgo, typeMeta } from "../utils/format";

/**
 * The knowledge record row. Hierarchy is carried by type — accent eyebrow,
 * title, preview, then a quiet metadata line — with a thin semantic rail on
 * the left. Actions fade in on hover/focus so the library stays calm.
 */
export function KnowledgeCard({ item, onOpen, onTogglePin, onEdit, onDelete }: {
  item: KnowledgeItem;
  onOpen: (item: KnowledgeItem) => void;
  onTogglePin: (id: string) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: string) => void;
}) {
  const { label, accent, dot } = typeMeta[item.type];
  const preview = item.description || item.content;

  return (
    <li className="group relative">
      {/* Semantic type rail — the one visual constant per record. */}
      <span className={`absolute left-0 top-3 h-[calc(100%-1.5rem)] w-px ${dot}`} aria-hidden="true" />
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-label={`${label}: ${item.title}`}
        className="w-full min-w-0 rounded-md py-3 pl-4 pr-16 text-left transition-all duration-200 hover:bg-accent/40 hover:translate-x-px motion-reduce:transition-none motion-reduce:hover:translate-x-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 sm:pr-24"
      >
        <p className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${accent}`}>{label}</p>
        <span className="mt-1 flex min-w-0 items-center gap-2">
          <span className="line-clamp-1 text-[13.5px] font-medium leading-snug">{item.title}</span>
          {item.pinned && (
            <Pin className="h-3 w-3 shrink-0 fill-primary/70 text-primary/80" aria-label="Pinned" />
          )}
        </span>
        {preview && (
          <span className="mt-1 line-clamp-1 block break-words text-[12px] leading-relaxed text-muted-foreground">
            {preview}
          </span>
        )}
        <span className="mt-2 flex min-w-0 items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
          <span className="shrink-0 normal-case tracking-normal">Updated {timeAgo(item.updatedAt)}</span>
          {item.source && !/^https?:\/\//i.test(item.source) && (
            <span className="truncate normal-case tracking-normal">· from {item.source}</span>
          )}
          {item.type === "LINK" && /^https?:\/\//i.test(item.source ?? "") && (
            <span className="shrink-0 normal-case tracking-normal">· external reference</span>
          )}
          {item.tags.length > 0 && (
            <span className="ml-auto hidden min-w-0 truncate normal-case tracking-normal font-mono text-[10px] sm:block">
              {item.tags.slice(0, 3).join("  ")}
            </span>
          )}
        </span>
      </button>

      <span className="absolute right-1 top-2 flex items-center gap-0.5 opacity-0 transition-opacity duration-200 motion-reduce:transition-none focus-within:opacity-100 group-hover:opacity-100">
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7 text-muted-foreground transition-transform duration-150 hover:text-foreground active:scale-90 motion-reduce:active:scale-100"
          aria-label={item.pinned ? "Unpin knowledge" : "Pin knowledge"}
          onClick={() => onTogglePin(item.id)}
        >
          {item.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-foreground" aria-label={`More actions for ${item.title}`}>
              <MoreHorizontal className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem onClick={() => onEdit(item)}>
              <Pencil className="mr-1.5 h-3 w-3" /> Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(item.id)}>
              <Trash2 className="mr-1.5 h-3 w-3" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </span>
    </li>
  );
}
