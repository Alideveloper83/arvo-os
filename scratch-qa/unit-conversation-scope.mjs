// Unit — conversation categorization and rail sectioning (authorised §6/§7).
//
// The global Workspace is a complete library: Normal Chats (`projectId` absent)
// and Project Chats grouped under the project's own name. Two rules make that a
// read-model concern rather than a rendering trick:
//
//   1. A chat is only a project chat while that project record still exists.
//      `removeProject` never writes to the conversation registry (no cascade —
//      §8), so the stale id has to resolve to nothing at read time. That is the
//      same orphan semantics the project registry already uses for tasks,
//      documents, memories and agents, and what the delete-impact copy promises
//      ("stay readable in the Workspace, labelled Unassigned").
//   2. Grouping reuses `rankConversations`; it never invents a second order, and
//      it never duplicates a record into two categories.
//
// Like `unit-conversation-query.mjs`, this imports the browser-free module
// directly through Node's TypeScript stripping — no runner, no dependency.
import {
  ownershipGroups, railSections, NORMAL_GROUP_LABEL, rankConversations,
} from "../src/domains/workspace/utils/conversation-query.ts";

const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, String(detail ?? "").slice(0, 240)]); return !!cond; };
const eq = (id, actual, expected) =>
  ok(id, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`);

const at = (y, mo, d, h = 9, mi = 0) => new Date(y, mo, d, h, mi, 0).toISOString();
const chat = (id, over = {}) => ({
  id, title: `chat ${id}`, pinned: false, updatedAt: at(2026, 10, 3, 9), messages: [], ...over,
});
/** The live directory: p1 and p2 exist (p2 is archived — still a real project). */
const names = { p1: "Arvo Platform", p2: "Legacy Atlas" };
const nameOf = (projectId) => names[projectId];

const plain = chat("plain");
const inP1New = chat("p1-new", { projectId: "p1", project: "Arvo Platform", updatedAt: at(2026, 10, 3, 11) });
const inP1Old = chat("p1-old", { projectId: "p1", project: "Arvo Platform", updatedAt: at(2026, 9, 20, 11) });
const inP2 = chat("p2", { projectId: "p2", project: "Legacy Atlas", updatedAt: at(2026, 10, 1, 8) });
const orphan = chat("orphan", { projectId: "gone", project: "Retired Corp", updatedAt: at(2026, 10, 2, 8) });
const nameOnly = chat("nameonly", { project: "Arvo Platform", updatedAt: at(2026, 10, 2, 9) });

// -- A. Category resolution ---------------------------------------------------
const all = [inP1Old, orphan, nameOnly, plain, inP2, inP1New];
const groups = ownershipGroups(all, nameOf);
const shape = (list) => list.map((g) => `${g.kind}|${g.label}|${g.conversations.map((c) => c.id).join(",")}`);

eq(
  "G1a every chat lands in exactly one group, and none is duplicated",
  groups.reduce((n, g) => n + g.conversations.length, 0),
  all.length,
);
eq("G1b the library opens with Normal Chats", shape(groups)[0], `normal|${NORMAL_GROUP_LABEL}|plain,nameonly,orphan`);
eq("G1c a live project id groups its chats under the project name", shape(groups)[1], "project|Arvo Platform|p1-new,p1-old");
eq("G1d project groups follow the normal group", groups.length, 3);
eq(
  "G1e project groups order by their newest chat, most recent first",
  groups.slice(1).map((g) => g.label),
  ["Arvo Platform", "Legacy Atlas"],
);
ok("G1f each group carries the project id it was resolved from", groups[1].projectId === "p1" && groups[2].projectId === "p2",
  JSON.stringify(groups.map((g) => g.projectId)));

// Orphan recovery — §8: the project is gone, the chat is not.
const orphanOnly = ownershipGroups([orphan], () => undefined);
eq("G1g a chat whose project record is gone is a Normal Chat", orphanOnly.length, 1);
eq("G1h the orphan is labelled as the normal category, not the dead project", orphanOnly[0].label, NORMAL_GROUP_LABEL);
eq("G1i grouping does not rewrite the stored record", orphanOnly[0].conversations[0].projectId, "gone");

// §6 defines the split on projectId alone, so a legacy name-only chat is not a project chat.
const legacy = ownershipGroups([nameOnly], nameOf);
eq("G1j a name-only chat without a project id stays a Normal Chat", legacy.map((g) => g.kind), ["normal"]);

// -- B. Ranking inside a category ---------------------------------------------
const bPinned = chat("p1-pin", { projectId: "p1", pinned: true, updatedAt: at(2026, 8, 1, 8) });
const bFresh = chat("p1-fresh", { projectId: "p1", updatedAt: at(2026, 10, 3, 11) });
const bOther = chat("p2-a", { projectId: "p2", updatedAt: at(2026, 10, 1, 8) });
const ranked = ownershipGroups([bFresh, bPinned, bOther, plain], nameOf);
eq("G2a pinned outranks a newer chat inside its own category", ranked[1].conversations.map((c) => c.id), ["p1-pin", "p1-fresh"]);
eq("G2b a pinned chat does not jump into another category", ranked.map((g) => g.label), [NORMAL_GROUP_LABEL, "Arvo Platform", "Legacy Atlas"]);
const p1 = ranked.find((g) => g.label === "Arvo Platform");
eq("G2c a category keeps the shared rank order", p1.conversations.map((c) => c.id), rankConversations(p1.conversations).map((c) => c.id));
eq("G2d grouping does not mutate its input", all.map((c) => c.id).join(","), "p1-old,orphan,nameonly,plain,p2,p1-new");

// -- C. Nothing is invented ---------------------------------------------------
eq("G2e a project with no chats is not an empty category", ownershipGroups([plain], nameOf).length, 1);
eq("G2f no chats, no categories", ownershipGroups([], nameOf), []);
const archived = chat("arch", { projectId: "p1", archived: true });
eq(
  "G2g archived state stays the caller's business, like the matcher's",
  ownershipGroups([archived], nameOf).map((g) => `${g.label}|${g.conversations.map((c) => c.id).join(",")}`).join("|"),
  "Arvo Platform|arch",
);

// -- D. Rail sections (the shape every category and the scoped rail share) ----
const s1 = chat("s-pin", { pinned: true, updatedAt: at(2026, 10, 3, 10) });
const s2 = chat("s-today", { updatedAt: at(2026, 10, 3, 10) });
const s3 = chat("s-yest", { updatedAt: at(2026, 10, 2, 10) });
const s4 = chat("s-week", { updatedAt: at(2026, 9, 30, 10) });
const s5 = chat("s-old", { updatedAt: at(2026, 8, 1, 10) });
const NOW = new Date(2026, 10, 3, 12, 0, 0).getTime();
const sections = railSections([s2, s3, s5, s4, s1], NOW);

eq("D1a the pinned section holds pinned chats only", sections.pinned.map((c) => c.id), ["s-pin"]);
eq("D1b buckets keep the shared calendar order", sections.buckets.map((b) => b.bucket).join(","), "today,yesterday,week,older");
eq("D1c rows land in their derived bucket", sections.buckets.map((b) => b.conversations.map((c) => c.id).join(",")).join("|"), "s-today|s-yest|s-week|s-old");
eq("D1d every chat is placed exactly once", [sections.pinned, ...sections.buckets.map((b) => b.conversations)].reduce((n, l) => n + l.length, 0), 5);
eq("D1e an empty list has no sections", railSections([], NOW), { pinned: [], buckets: [] });
eq("D1f an unparseable stamp is Older, the same rule the buckets use", railSections([chat("s-bad", { updatedAt: "2m ago" })], NOW).buckets.map((b) => b.bucket).join(","), "older");
const partial = railSections([s2, s5], NOW);
eq("D1g a bucket with no chats is not announced", partial.buckets.map((b) => b.bucket).join(","), "today,older");

const pass = results.filter(([, p]) => p).length;
for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
console.log(`UNIT-SCOPE: ${pass}/${results.length} pass`);
process.exit(pass === results.length ? 0 : 1);
