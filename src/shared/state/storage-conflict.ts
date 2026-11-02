import { toast } from "sonner";

/**
 * One honest notice for the rare cross-tab conflict the revisioned stores
 * cannot resolve by re-applying their own mutation (two tabs writing the same
 * document at the same instant). The data layer has already adopted the newer
 * document and shown it, so the only truthful statement left is that *this*
 * change did not land and needs to be retried.
 *
 * Deliberately distinct from the storage-failure copy the hooks use
 * ("Couldn't save — browser storage is full or blocked."): the cause here is a
 * concurrent writer, not a blocked quota, and saying otherwise would send the
 * user to clear their browser instead of retrying.
 *
 * Throttled because a single user gesture can touch several stores at once.
 */
const MESSAGE = "Another tab changed this data first — your latest change wasn't applied. The current version is shown, so you can try again.";
const THROTTLE_MS = 6000;

let lastShownAt = 0;

export function notifyStorageConflict(): void {
  const now = Date.now();
  if (now - lastShownAt < THROTTLE_MS) return;
  lastShownAt = now;
  toast.warning(MESSAGE, { duration: 7000 });
}
