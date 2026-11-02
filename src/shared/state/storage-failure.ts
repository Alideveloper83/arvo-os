import { toast } from "sonner";

/**
 * The notice for a write that never reached storage.
 *
 * Registry-backed screens can mutate in memory and look saved while the
 * compare-and-swap commit failed outright (quota full, private mode, storage
 * disabled). Write-first means the stored document — and the next reload —
 * simply never gained the change, so silence here reads as success. The hooks
 * that can check the result use this exact sentence already; this module exists
 * so the seams that cannot check it can say the same thing instead of nothing.
 *
 * Deliberately distinct from `notifyStorageConflict()`: there the cause is a
 * concurrent tab and retrying helps; here the cause is storage and saying
 * otherwise would send the user to the wrong fix.
 *
 * Throttled and single-id because one gesture can touch several collections.
 */
export const STORAGE_FAILURE_MESSAGE = "Couldn't save — browser storage is full or blocked.";

const THROTTLE_MS = 4000;

let lastShownAt = 0;

export function notifyStorageFailure(): void {
  const now = Date.now();
  if (now - lastShownAt < THROTTLE_MS) return;
  lastShownAt = now;
  toast.error(STORAGE_FAILURE_MESSAGE, { id: "arvo-storage-failure", duration: 6000 });
}
