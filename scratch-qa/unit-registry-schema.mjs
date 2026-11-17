// Unit — versioned registry document schema + lossless v1→v2 migration (Task 001B).
//
// The cutover moves the whole unified registry to a versioned authoritative key.
// These assertions guard the pure document contract: a v2 document round-trips
// without dropping unknown fields, an unsupported version is refused rather than
// coerced, malformed data is reported (never silently filtered), and the v1→v2
// transform preserves every record and collection exactly. Node strips the types
// from the .ts module on plain import, so no runner or dependency is needed and
// the module under test stays browser-free.
import {
  SCHEMA_VERSION,
  parseRegistryDocument,
  parseLegacyV1,
  migrateV1Document,
  assembleRegistry,
  pruneRetiredDemo,
  serializeDocument,
} from "../src/domains/projects/state/registry-schema.ts";

const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, String(detail ?? "").slice(0, 240)]); return !!cond; };
const eq = (id, actual, expected) =>
  ok(id, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`);

const item = (id, over = {}) => ({ id, projectId: "p1", title: `t ${id}`, ...over });
const project = (id, over = {}) => ({
  id, name: `Project ${id}`, description: "d", progress: 0, status: "active",
  tasks: [item(`${id}-t1`)], documents: [item(`${id}-d1`)], memories: [item(`${id}-m1`)],
  agents: [item(`${id}-a1`, { scope: "project" })], sprints: [], milestones: [], integrations: [],
  ...over,
});
const v2doc = (over = {}) => ({
  version: 2, revision: 0, origin: "fresh",
  projects: [project("p1")], universalAgents: [item("u1", { scope: "universal" })],
  orphans: { tasks: [item("o-t", { projectId: "gone" })], documents: [], memories: [], agents: [] },
  ...over,
});

// -- schema version + round-trip ---------------------------------------------
eq("S1a schema version is 2", SCHEMA_VERSION, 2);
const rich = v2doc({ futureRoot: { keep: true }, projects: [project("p1", { futureProject: 7 })] });
rich.projects[0].tasks[0].futureItem = "keep";
rich.orphans.futureOrphan = [1, 2, 3];
const parsed = parseRegistryDocument(JSON.parse(serializeDocument(rich)));
ok("S1b a valid v2 document parses", parsed.ok === true, parsed.ok ? "" : parsed.reason);
if (parsed.ok) {
  eq("S1c unknown root field survives", parsed.doc.futureRoot, { keep: true });
  eq("S1d unknown project field survives", parsed.doc.projects[0].futureProject, 7);
  eq("S1e unknown item field survives", parsed.doc.projects[0].tasks[0].futureItem, "keep");
  eq("S1f unknown orphan field survives", parsed.doc.orphans.futureOrphan, [1, 2, 3]);
  eq("S1g revision survives", parsed.doc.revision, 0);
}

// -- refusal instead of coercion ---------------------------------------------
eq("S2a null is corrupt", parseRegistryDocument(null), { ok: false, reason: "corrupt" });
eq("S2b a scalar is corrupt", parseRegistryDocument(42), { ok: false, reason: "corrupt" });
eq("S2c version 1 is unsupported, not coerced", parseRegistryDocument(v2doc({ version: 1 })), { ok: false, reason: "unsupported-schema" });
eq("S2d a future version is unsupported", parseRegistryDocument(v2doc({ version: 3 })), { ok: false, reason: "unsupported-schema" });
eq("S2e a string version is unsupported", parseRegistryDocument(v2doc({ version: "2" })), { ok: false, reason: "unsupported-schema" });
eq("S2f missing version is unsupported", parseRegistryDocument(v2doc({ version: undefined })), { ok: false, reason: "unsupported-schema" });
eq("S2g a negative revision is invalid", parseRegistryDocument(v2doc({ revision: -1 })), { ok: false, reason: "invalid-data" });
eq("S2h a fractional revision is invalid", parseRegistryDocument(v2doc({ revision: 1.5 })), { ok: false, reason: "invalid-data" });
eq("S2i projects must be an array", parseRegistryDocument(v2doc({ projects: {} })), { ok: false, reason: "invalid-data" });
eq("S2j migration requires migratedAt", parseRegistryDocument(v2doc({ origin: "migration" })), { ok: false, reason: "invalid-data" });
eq("S2k migration rejects malformed migratedAt", parseRegistryDocument(v2doc({ origin: "migration", migratedAt: "not-a-timestamp" })), { ok: false, reason: "invalid-data" });
ok("S2l migration accepts a valid migratedAt", parseRegistryDocument(v2doc({ origin: "migration", migratedAt: "2026-11-08T00:00:00.000Z" })).ok === true);
ok("S2m fresh documents do not require migratedAt", parseRegistryDocument(v2doc({ origin: "fresh" })).ok === true);

// -- malformed records are reported, never silently dropped -------------------
const badProject = v2doc(); badProject.projects.push({ name: "no id" });
eq("S3a a project without an id invalidates the document", parseRegistryDocument(badProject), { ok: false, reason: "invalid-data" });
const badItem = v2doc(); badItem.projects[0].tasks.push({ title: "no id" });
eq("S3b an entity without an id invalidates the document", parseRegistryDocument(badItem), { ok: false, reason: "invalid-data" });
const badOrphan = v2doc(); badOrphan.orphans.memories = "nope";
eq("S3c a non-array orphan collection is invalid", parseRegistryDocument(badOrphan), { ok: false, reason: "invalid-data" });

// -- legacy v1 validation -----------------------------------------------------
const v1 = { version: 1, projects: [project("p1")], universalAgents: [], orphans: { tasks: [], documents: [], memories: [], agents: [] } };
ok("S4a a valid v1 payload is accepted", parseLegacyV1(v1).ok === true);
eq("S4b v1 null is corrupt", parseLegacyV1(null), { ok: false, reason: "corrupt" });
eq("S4c a v2 payload is not a v1 source", parseLegacyV1(v2doc()), { ok: false, reason: "unsupported-schema" });
eq("S4d an unknown legacy version is refused", parseLegacyV1({ version: 9, projects: [] }), { ok: false, reason: "unsupported-schema" });
const v1bad = { version: 1, projects: [{ name: "x" }] };
eq("S4e a malformed legacy project is invalid, not filtered", parseLegacyV1(v1bad), { ok: false, reason: "invalid-data" });

// -- lossless migration -------------------------------------------------------
const v1rich = {
  version: 1, futureRoot: "keep",
  projects: [project("p1", { futureProject: { a: 1 } }), project("p2")],
  universalAgents: [item("u1", { scope: "universal", extra: true })],
  orphans: { tasks: [item("ot", { projectId: "gone" })], documents: [item("od")], memories: [item("om")], agents: [item("oa")], futureOrphan: 9 },
};
const migrated = migrateV1Document(v1rich, "2026-11-08T00:00:00.000Z");
eq("S5a migration bumps the version to 2", migrated.version, 2);
eq("S5b migration starts at revision 0", migrated.revision, 0);
eq("S5c migration records its origin", migrated.origin, "migration");
eq("S5d migration stamps a time", migrated.migratedAt, "2026-11-08T00:00:00.000Z");
eq("S5e every project survives", migrated.projects.map((p) => p.id), ["p1", "p2"]);
eq("S5f unknown root field survives migration", migrated.futureRoot, "keep");
eq("S5g unknown project field survives migration", migrated.projects[0].futureProject, { a: 1 });
eq("S5h universal agents survive", migrated.universalAgents.map((a) => a.id), ["u1"]);
eq("S5i every orphan collection survives", {
  t: migrated.orphans.tasks.map((x) => x.id), d: migrated.orphans.documents.map((x) => x.id),
  m: migrated.orphans.memories.map((x) => x.id), a: migrated.orphans.agents.map((x) => x.id),
}, { t: ["ot"], d: ["od"], m: ["om"], a: ["oa"] });
eq("S5j unknown orphan field survives", migrated.orphans.futureOrphan, 9);
ok("S5k the migrated document validates as v2", parseRegistryDocument(migrated).ok === true);
const v1missing = { version: 1, projects: [{ id: "p1", name: "n", description: "d" }] };
const filled = migrateV1Document(v1missing);
ok("S5l missing reserved collections are filled, not dropped", parseRegistryDocument(filled).ok === true);
eq("S5m filling adds empty arrays only", filled.projects[0].tasks, []);

// -- assembly distributes by owner -------------------------------------------
const assembled = assembleRegistry(
  [{ id: "p1", name: "n", description: "d" }],
  { tasks: [item("t-in"), item("t-orphan", { projectId: "gone" })], documents: [], memories: [],
    agents: [item("a-in", { scope: "project" }), item("a-uni", { scope: "universal" }), item("a-orphan", { scope: "project", projectId: "gone" })] },
);
eq("S6a assembly is version 2", assembled.version, 2);
eq("S6b owned task lands in its project", assembled.projects[0].tasks.map((t) => t.id), ["t-in"]);
eq("S6c homeless task lands in orphans", assembled.orphans.tasks.map((t) => t.id), ["t-orphan"]);
eq("S6d universal agent is project-independent", assembled.universalAgents.map((a) => a.id), ["a-uni"]);
eq("S6e owned agent lands in its project", assembled.projects[0].agents.map((a) => a.id), ["a-in"]);
eq("S6f homeless agent lands in orphans", assembled.orphans.agents.map((a) => a.id), ["a-orphan"]);

// -- retired-demo prune keeps user data --------------------------------------
const RETIRED = ["p2", "p3", "p4"];
const pruned = pruneRetiredDemo({
  projects: [project("p1"), project("p2"), project("qa-user")],
  orphans: { tasks: [item("keep", { projectId: "qa-user" }), item("drop", { projectId: "p2" })], documents: [], memories: [], agents: [] },
}, RETIRED);
eq("S7a retired demo id is pruned", pruned.projects.map((p) => p.id), ["p1", "qa-user"]);
eq("S7b a user project is never pruned", pruned.projects.some((p) => p.id === "qa-user"), true);
eq("S7c the retired project's orphan goes with it", pruned.orphans.tasks.map((t) => t.id), ["keep"]);
const once = pruneRetiredDemo(pruned, RETIRED);
eq("S7d the prune is idempotent", once.projects.map((p) => p.id), ["p1", "qa-user"]);
const approvedDemoCleanup = pruneRetiredDemo({
  projects: [{ id: "p1" }, { id: "user-project" }],
  orphans: {
    tasks: [{ id: "demo-task", projectId: "p1" }, { id: "user-task", projectId: "user-project" }],
    documents: [], memories: [], agents: [],
  },
}, ["p1"]);
eq("S7e approved exact demo cleanup removes Arvo Platform only", approvedDemoCleanup, {
  projects: [{ id: "user-project" }],
  orphans: { tasks: [{ id: "user-task", projectId: "user-project" }], documents: [], memories: [], agents: [] },
});

// -- report -------------------------------------------------------------------
const pass = results.filter(([, p]) => p).length;
for (const [id, p, detail] of results) console.log(`${p ? "PASS" : "FAIL"}  ${id}${p ? "" : "  -> " + detail}`);
console.log(`\nUNIT-REGISTRY-SCHEMA: ${pass}/${results.length} pass`);
process.exit(pass === results.length ? 0 : 1);
