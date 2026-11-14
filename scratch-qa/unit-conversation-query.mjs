// Unit — shared conversation query layer (Feature 003 "Binding behaviour").
//
// One matcher, one ranking, one title derivation, consumed by the rail, global
// search and the command palette. Node strips the types from the .ts module on
// plain `import`, so this needs no test runner and no dependency; the module
// under test must therefore stay browser-free (type-only imports, no `@/`
// alias, no DOM).
//
// Coverage this suite exists for: search over message *bodies* (zero coverage
// before this pass), pinned-then-recency ordering inside a bucket, calendar
// buckets that do not drift the way a rolling-24h rule does, and the 48-char
// derived title.
import {
  deriveTitle, rankConversations, bucketOf, matchesConversation, searchConversations,
} from "../src/domains/workspace/utils/conversation-query.ts";

const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, String(detail ?? "").slice(0, 240)]); return !!cond; };
const eq = (id, actual, expected) =>
  ok(id, actual === expected, `got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`);

// Month arguments are 0-based: 8 = Sep, 9 = Oct, 10 = Nov.
const NOW = new Date(2026, 10, 3, 12, 0, 0).getTime(); // 2026-11-03 12:00 local
const at = (y, mo, d, h = 9, mi = 0) => new Date(y, mo, d, h, mi, 0).toISOString();
const chat = (id, over = {}) => ({
  id, title: `chat ${id}`, pinned: false, updatedAt: at(2026, 10, 3, 9), messages: [], ...over,
});

// -- deriveTitle --------------------------------------------------------------
const LONG = "x".repeat(60) + " ".repeat(60) + "tail";
const longTitle = deriveTitle(LONG);
ok("T1a long prompt caps at 48 characters", longTitle.length === 48, `len=${longTitle.length}`);
ok("T1b long prompt ends with an ellipsis", longTitle.endsWith("…"), longTitle.slice(-3));
eq("T1c short prompt is kept verbatim", deriveTitle("Fix the login bug"), "Fix the login bug");
eq("T1d inner whitespace collapses", deriveTitle("  spaced   out  "), "spaced out");
eq("T1e blank prompt falls back", deriveTitle("   \n  "), "New conversation");
eq("T1f exactly-48 prompt is not truncated", deriveTitle("a".repeat(48)).length, 48);
eq("T1g newlines fold into spaces", deriveTitle("line one\nline two"), "line one line two");

// -- rankConversations --------------------------------------------------------
const pinnedOlder = chat("p", { pinned: true, updatedAt: at(2026, 9, 1, 8) });
const freshUnpinned = chat("f", { updatedAt: at(2026, 10, 3, 11) });
const midUnpinned = chat("m", { updatedAt: at(2026, 10, 2, 11) });
const staleUnpinned = chat("s", { updatedAt: at(2026, 8, 1, 11) });
const input = [midUnpinned, staleUnpinned, freshUnpinned, pinnedOlder];
const ranked = rankConversations(input);
eq("T2a pinned outranks a much newer chat", ranked[0].id, "p");
eq("T2b unpinned sort updatedAt descending", ranked.slice(1).map((c) => c.id).join(","), "f,m,s");
eq("T2c ranking does not mutate its input", input.map((c) => c.id).join(","), "m,s,f,p");
const tieA = chat("t1", { updatedAt: at(2026, 10, 3, 10) });
const tieB = chat("t2", { updatedAt: at(2026, 10, 3, 10) });
eq("T2d equal timestamps are stable (source order wins)", rankConversations([tieA, tieB]).map((c) => c.id).join(","), "t1,t2");
eq("T2e empty list ranks to empty", rankConversations([]).length, 0);

// -- bucketOf (calendar days, not a rolling 24-hour window) -------------------
eq("T3a same-day timestamp is today", bucketOf(at(2026, 10, 3, 0, 5), NOW), "today");
eq("T3b calendar yesterday is yesterday even inside 24h", bucketOf(at(2026, 10, 2, 23, 30), NOW), "yesterday");
eq("T3c three days ago is this week", bucketOf(at(2026, 9, 31, 9), NOW), "week");
eq("T3d ten days ago is older", bucketOf(at(2026, 9, 24, 9), NOW), "older");
eq("T3e six days ago is still this week", bucketOf(at(2026, 9, 28, 9), NOW), "week");
eq("T3f future timestamp is today", bucketOf(at(2026, 10, 4, 9), NOW), "today");
eq("T3g unparseable timestamp is older", bucketOf("2m ago", NOW), "older");

// -- matchesConversation / searchConversations --------------------------------
// "cohort" appears only in the assistant reply (messages[1]); "churn" only in
// the user prompt (messages[0]); neither is in the title.
const bodyOnly = chat("b", { title: "Q3 planning", messages: [
  { id: "m1", role: "user", content: "Summarize the churn report", createdAt: at(2026, 10, 3, 9) },
  { id: "m2", role: "assistant", content: "Churn rose 4 points in cohort X.", createdAt: at(2026, 10, 3, 9) },
] });
eq("T4a term found only in messages[1].content matches", matchesConversation(bodyOnly, "cohort"), true);
eq("T4b term found only in messages[0].content matches", matchesConversation(bodyOnly, "churn"), true);
eq("T4c term in the title matches", matchesConversation(bodyOnly, "Q3"), true);
eq("T4d match is case-insensitive", matchesConversation(bodyOnly, "COHORT X"), true);
eq("T4e unrelated term does not match", matchesConversation(bodyOnly, "kubernetes"), false);
eq("T4f empty term matches nothing (caller skips searching)", matchesConversation(bodyOnly, "   "), false);
eq("T4g archived is the caller's business, not the matcher's", matchesConversation({ ...bodyOnly, archived: true }, "cohort"), true);

const pool = [bodyOnly, chat("t", { title: "Churn deep dive" }), chat("n", { title: "Unrelated" })];
const found = searchConversations(pool, "churn");
eq("T4h search hits both the title match and the body match", found.map((h) => h.conversation.id).sort().join(","), "b,t");
const bodyHit = found.find((h) => h.conversation.id === "b");
ok("T4i body-only hit carries a snippet", typeof bodyHit?.snippet === "string", JSON.stringify(bodyHit?.snippet));
ok("T4j snippet contains the matched term", (bodyHit?.snippet ?? "").toLowerCase().includes("churn"), bodyHit?.snippet);
eq("T4k title hit needs no snippet", found.find((h) => h.conversation.id === "t")?.snippet, undefined);
eq("T4l body hit ranked by recency, not relevance order", found[0].conversation.id, "b");
eq("T4m blank term returns the whole ranked list", searchConversations(pool, "").length, 3);
eq("T4n search does not mutate its input", pool.map((c) => c.id).join(","), "b,t,n");

const pass = results.filter(([, p]) => p).length;
for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
console.log(`UNIT-QUERY: ${pass}/${results.length} pass`);
process.exit(pass === results.length ? 0 : 1);
