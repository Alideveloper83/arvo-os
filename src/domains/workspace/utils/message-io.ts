/**
 * Text download through a transient object URL. Returns false when the browser
 * refused, so the UI only ever says the file was saved when it actually was.
 */
export function downloadTextFile(filename: string, body: string, mime = "text/markdown"): boolean {
  try {
    const url = URL.createObjectURL(new Blob([body], { type: `${mime};charset=utf-8` }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}

/** Filesystem-safe name for a chat/artifact title. */
export function slugify(value: string, fallback = "arvo"): string {
  const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  return slug || fallback;
}
