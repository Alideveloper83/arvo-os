// W1-T3 Step 7: the legacy-seed prune has to work against a document that a real
// browser already holds, so this drives the app itself through CDP: seed the old
// shape into localStorage, reload, and read back what the store persisted.
import { Session } from "./cdp.mjs";

const results = [];
const ok = (id, cond, detail = "") => {
  results.push([id, !!cond, String(detail).slice(0, 240)]);
};
const eq = (id, actual, expected) =>
  ok(id, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`);

const KEY = "arvo:conversations";
const REV = `${KEY}:rev`;
const URL = "http://127.0.0.1:8080/workspace";

// The pre-Workspace-V1 document: relative `updatedAt`, a persisted `bucket`, a
// `model` per chat, project *names*, plus two chats pointing at retired demo
// projects and one chat a real user wrote.
const LEGACY_DOC = [
  { id: "c1", title: "Scope the Arvo Platform MVP with agents and Forge", pinned: true, updatedAt: "2m ago", bucket: "today", model: "Claude Sonnet 4", project: "Arvo Platform", preview: "Here's a minimal scope…",
    messages: [{ id: "m1", role: "user", content: "Help me scope the Arvo Platform MVP.", createdAt: "10:02" }] },
  { id: "c2", title: "Research: AutoGPT vs CrewAI vs LangGraph", pinned: true, updatedAt: "1h ago", bucket: "today", model: "GPT-4o", project: "Arvo Platform", preview: "Compare frameworks.", messages: [] },
  { id: "c3", title: "Marketing launch plan", pinned: false, updatedAt: "3h ago", bucket: "today", model: "Claude Sonnet 4", project: "Arvo Platform", preview: "Draft a launch plan.", messages: [] },
  { id: "c4", title: "SaaS pricing model exploration", pinned: false, updatedAt: "Yesterday", bucket: "yesterday", model: "Gemini 1.5 Pro", project: "Arvo Platform", preview: "Freemium vs trial.", messages: [] },
  { id: "c5", title: "Onboarding copy revision pass", pinned: false, updatedAt: "Yesterday", bucket: "yesterday", model: "Claude Sonnet 4", project: "Arvo Platform", preview: "Tighten microcopy.", messages: [] },
  { id: "c7", title: "Competitive teardown — Notion AI", pinned: false, updatedAt: "5d ago", bucket: "week", model: "GPT-4o", project: "Arvo Platform", preview: "Screens, pricing.", messages: [] },
  { id: "c8", title: "Old brainstorm — naming exercises", pinned: false, updatedAt: "3w ago", bucket: "older", model: "GPT-4o", project: "Arvo Platform", preview: "Domain checks.", messages: [] },
  { id: "legacy-retired-id", title: "Budget plan", pinned: false, updatedAt: "4d ago", bucket: "week", projectId: "p2", project: "Student Budget Tracker", messages: [] },
  { id: "legacy-retired-name", title: "Exam prep", pinned: false, updatedAt: "6d ago", bucket: "week", project: "ExamReady", messages: [] },
  { id: "user-chat-1", title: "My own migration notes", pinned: false, updatedAt: "2h ago", bucket: "today", projectId: "p1", project: "Arvo Platform", preview: "Q3 migration plan",
    messages: [
      { id: "u1", role: "user", content: "Q3 migration plan for the billing service.", createdAt: "08:15" },
      { id: "u2", role: "assistant", content: "Here is a phased plan.", createdAt: "08:16", feedback: "up" },
    ] },
];

const readDoc = () => `JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}) || "null")`;

const s = await Session.create(URL);
try {
  // A fresh profile writes the current seeds; overwrite them with the legacy
  // document, then reload so the store runs its real load path against it.
  await s.ev(
    `(() => { localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(LEGACY_DOC))});` +
      ` localStorage.setItem(${JSON.stringify(REV)}, "3"); return true; })()`
  );
  const seeded = await s.ev(`(${readDoc()} || []).map((c) => c.id)`);
  eq("L0 fixture holds the superseded seed set", seeded.length, 10);

  await s.reload();
  await s.hydrated();

  const after = await s.ev(`(${readDoc()} || [])`);
  const ids = after.map((c) => c.id);
  eq("L1 legacy sample ids are gone", ids.filter((id) => /^c\d$/.test(id)), []);
  ok("L2 the current seeds were adopted", ids.includes("sample-roadmap") && ids.includes("sample-scope"), ids.join(","));
  eq("L3 retired-project chats pruned by id and by name", ids.filter((id) => id.startsWith("legacy-retired")), []);
  ok("L4 the user's own chat survived", ids.includes("user-chat-1"), ids.join(","));
  eq("L5 the document converges on exactly the survivors", ids.slice().sort(), ["sample-roadmap", "sample-scope", "user-chat-1"]);

  const user = after.find((c) => c.id === "user-chat-1");
  eq("L6 user messages untouched", user.messages.map((m) => m.id), ["u1", "u2"]);
  eq("L7 stored rating survives the load", user.messages[1].feedback, "up");
  eq("L8 a legacy bucket is tolerated, not fatal", user.bucket, "today");
  ok("L9 a legacy relative updatedAt still parses for the rail", user.updatedAt === "2h ago", String(user.updatedAt));

  const seed = after.find((c) => c.id === "sample-scope");
  ok("L10 adopted seeds carry an ISO updatedAt", typeof seed.updatedAt === "string" && seed.updatedAt.includes("T"), String(seed.updatedAt));
  eq("L11 adopted seeds write no bucket", seed.bucket, undefined);
  eq("L12 the project seed resolves its id", seed.projectId, "p1");

  // A second load must be a no-op: adoption is gated on the prune having removed
  // a sample, so nothing reappears and the survivors stay survivors.
  await s.reload();
  await s.hydrated();
  const again = (await s.ev(`(${readDoc()} || [])`)).map((c) => c.id).sort();
  eq("L13 reload is idempotent", again, ids.slice().sort());

  const bodyText = await s.ev(`document.body.innerText`);
  ok("L14 the rail renders the surviving user chat", bodyText.includes("My own migration notes"), "");
  ok("L15 no retired demo project is labelled anywhere", !/Student Budget Tracker|ExamReady|GradeMate/.test(bodyText), "");
  eq("L16 the superseded sample titles are not rendered", /AutoGPT vs CrewAI|SaaS pricing model|Competitive teardown/.test(bodyText), false);
  eq("L17 no app console error during migration", s.appErrors(), []);
} finally {
  await s.close();
}

const pass = results.filter(([, good]) => good).length;
for (const [id, good, detail] of results) console.log(`${good ? "PASS " : "FAIL "} ${id}${detail ? ` — ${detail}` : ""}`);
console.log(`\nLIVE-SEED-MIGRATION: ${pass}/${results.length} pass`);
process.exit(pass === results.length ? 0 : 1);
