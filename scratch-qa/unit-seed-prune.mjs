// Unit — seed-chat prune for the conversation registry (Feature 003).
//
// The registry adopts its demo chats once, exactly like the project registry, so
// shrinking the seed list cannot reach a browser that already persisted them:
// the stale samples have to be pruned from the stored document instead. That
// prune must never touch a chat a real user created, and specifically must not
// prune one merely because its *project name* resembles a retired demo name —
// name matching is only a fallback for records that never resolved an id.
//
// Node strips the types from the .ts module on plain `import`, so this needs no
// test runner and no dependency; the module under test stays browser-free.
import { LEGACY_SEED_CHAT_IDS, pruneSeedChats } from "../src/domains/workspace/utils/seed-prune.ts";

const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, String(detail ?? "").slice(0, 240)]); return !!cond; };
const eq = (id, actual, expected) =>
  ok(id, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`);

const RETIRED = { projectIds: ["p2", "p3", "p4"], projectNames: ["Student Budget Tracker", "ExamReady", "GradeMate"] };
const idsOf = (list) => list.map((c) => c.id).join(",");

const chat = (id, over = {}) => ({ id, title: `chat ${id}`, messages: [], ...over });

// -- legacy seed ids ----------------------------------------------------------
eq("P1a every legacy seed id is listed", LEGACY_SEED_CHAT_IDS.slice().sort(), ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8"]);
const allLegacy = LEGACY_SEED_CHAT_IDS.map((id) => chat(id));
eq("P1b the eight legacy ids are all removed", pruneSeedChats(allLegacy, RETIRED.projectIds, RETIRED.projectNames), []);
eq("P1c the current demo seeds survive the prune", idsOf(
  pruneSeedChats([chat("sample-scope"), chat("sample-roadmap"), ...allLegacy], RETIRED.projectIds, RETIRED.projectNames),
), "sample-scope,sample-roadmap");

// -- user data is never collateral -------------------------------------------
const mixed = [
  chat("7c0e2a54-0000-4000-8000-000000000001", { projectId: "p1", project: "Arvo Platform" }),
  chat("c3"),
  chat("7c0e2a54-0000-4000-8000-000000000002", { projectId: "p9", project: "My own thing" }),
  chat("7c0e2a54-0000-4000-8000-000000000003"),
];
eq("P2a a user chat sharing no id survives, in order", idsOf(
  pruneSeedChats(mixed, RETIRED.projectIds, RETIRED.projectNames),
), "7c0e2a54-0000-4000-8000-000000000001,7c0e2a54-0000-4000-8000-000000000002,7c0e2a54-0000-4000-8000-000000000003");
ok("P2b a global user chat with no project at all survives", pruneSeedChats(
  [chat("uuid-global")], RETIRED.projectIds, RETIRED.projectNames,
).length === 1);

// -- name matching is only an id-less fallback --------------------------------
const namedRetired = chat("uuid-user", { project: "ExamReady" });
const namedRetiredWithId = chat("7c0e2a54-0000-4000-8000-000000000009", {
  projectId: "p1", project: "ExamReady",
});
const retiredById = chat("7c0e2a54-0000-4000-8000-00000000000A", { projectId: "p3", project: "Arvo Platform" });
eq("P3a a chat that never resolved an id falls back to the retired name", pruneSeedChats(
  [namedRetired], RETIRED.projectIds, RETIRED.projectNames,
), []);
eq("P3b a chat whose id resolves to a live project survives a retired name", pruneSeedChats(
  [namedRetiredWithId], RETIRED.projectIds, RETIRED.projectNames,
).map((c) => c.id), ["7c0e2a54-0000-4000-8000-000000000009"]);
eq("P3c a retired project id is pruned even when the name looks live", pruneSeedChats(
  [retiredById], RETIRED.projectIds, RETIRED.projectNames,
), []);

// -- idempotence and purity ---------------------------------------------------
const once = pruneSeedChats(mixed, RETIRED.projectIds, RETIRED.projectNames);
eq("P4a pruning twice changes nothing", idsOf(pruneSeedChats(once, RETIRED.projectIds, RETIRED.projectNames)), idsOf(once));
const source = [chat("c1"), chat("keep")];
const snapshot = idsOf(source);
pruneSeedChats(source, RETIRED.projectIds, RETIRED.projectNames);
eq("P4b the input list is not mutated", idsOf(source), snapshot);
eq("P4c an empty registry prunes to empty", pruneSeedChats([], RETIRED.projectIds, RETIRED.projectNames), []);

// -- report -------------------------------------------------------------------
const pass = results.filter(([, p]) => p).length;
for (const [id, p, detail] of results) console.log(`${p ? "PASS" : "FAIL"}  ${id}${p ? "" : "  -> " + detail}`);
console.log(`\nUNIT-PRUNE: ${pass}/${results.length} pass`);
process.exit(pass === results.length ? 0 : 1);
