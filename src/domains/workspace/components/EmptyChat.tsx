/**
 * An empty thread. Users start a conversation by typing and sending their first
 * message.
 */
export function EmptyChat(): JSX.Element {
  return (
    <div className="space-y-6 py-16 text-center">
      <div>
        <h3 className="text-lg font-semibold">Start a conversation</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Each chat persists in this browser as soon as you send its first message.
        </p>
      </div>
    </div>
  );
}
