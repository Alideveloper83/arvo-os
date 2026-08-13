/** Small fuzzy scorer. Returns 0 if no match, higher is better. */
export function score(query: string, text: string): number {
  if (!query) return 1;
  const q = query.toLowerCase(); const t = text.toLowerCase();
  if (t === q) return 1000;
  if (t.startsWith(q)) return 500 - t.length;
  const idx = t.indexOf(q);
  if (idx !== -1) return 200 - idx;
  // subsequence
  let ti = 0, hits = 0;
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi];
    const found = t.indexOf(c, ti);
    if (found === -1) return 0;
    hits += 10 - Math.min(9, found - ti);
    ti = found + 1;
  }
  return hits;
}
