import { toast } from "sonner";

/**
 * Clipboard writes fail in a background tab, over http, or when the browser
 * blocks the API. Callers must not report success they did not observe, so the
 * result is awaited and the failure path is surfaced.
 */
export async function copyText(text: string, success?: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    if (success) toast.success(success);
    return true;
  } catch {
    toast.error("Couldn't copy — the browser blocked clipboard access.");
    return false;
  }
}
