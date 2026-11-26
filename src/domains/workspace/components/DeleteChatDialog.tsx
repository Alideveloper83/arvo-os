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

export function DeleteChatDialog({
  chat,
  open,
  onOpenChange,
  onConfirm,
}: {
  chat: { title: string; messages: { id: string }[] } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete &quot;{chat?.title ?? "this chat"}&quot;?</AlertDialogTitle>
          <AlertDialogDescription>
            {chat && chat.messages.length > 0
              ? `This chat and its ${chat.messages.length} message${chat.messages.length === 1 ? " is" : "s are"} removed permanently from this browser.`
              : "This chat is removed permanently from this browser."}{" "}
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
