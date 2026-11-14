import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import type { Message } from "../types/workspace.types";

/** The message text is quoted so the reader can see which exchange is going. */
function excerpt(text: string): string {
  return text.length > 90 ? `${text.slice(0, 90)}…` : text;
}

/**
 * Confirmation for deleting one request. Whether an answer is lost with it is
 * read from the thread itself, so the copy never promises to remove a reply that
 * was never there — and Cancel is the only other button, which destroys nothing.
 */
export function DeleteMessageDialog({
  open,
  messages,
  messageId,
  text,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  messages: Message[];
  messageId: string;
  text: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const at = messages.findIndex((m) => m.id === messageId);
  const paired = at >= 0 && messages[at + 1]?.role === "assistant";

  return (
    <AlertDialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {paired ? "Delete this message and its reply?" : "Delete this message?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {paired
              ? `"${excerpt(text)}" and the reply it produced are removed permanently from this browser.`
              : `"${excerpt(text)}" is removed permanently from this browser.`}{" "}
            This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={onConfirm}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
