import { Fragment } from "react";
import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { rowActions, type RowActionHandlers } from "./ConversationRowActions";
import type { Conversation } from "../types/workspace.types";

/** The kebab on a rail row. Same six actions as the right-click menu, same order. */
export function ConversationRowMenu({
  conversation,
  actions,
}: {
  conversation: Conversation;
  actions: RowActionHandlers;
}) {
  const items = rowActions(conversation, actions);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Chat actions for ${conversation.title}`}
          className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground"
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {items.map((item) => (
          <Fragment key={item.key}>
            {item.separatorBefore && <DropdownMenuSeparator />}
            <DropdownMenuItem
              onSelect={item.run}
              className={item.danger ? "text-destructive focus:text-destructive" : undefined}
            >
              <item.icon className="mr-2 h-3.5 w-3.5" />
              {item.label}
            </DropdownMenuItem>
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
