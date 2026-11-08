// Unit tests for deterministic Context-Aware Project Routing (authorised §3).
//
// The matcher is pure and browser-free, so the routing contract can be proven
// without a dev server: every example in the authorisation is asserted here,
// plus the normalization and shared-token rules it states. A suggestion is only
// ever a *suggestion* — this module decides which project qualifies, never who
// owns the conversation (that is the user's final selection at submission).
import { suggestProject } from "../src/domains/projects/utils/project-intent.ts";

let pass = 0;
let fail = 0;
const eq = (id, actual, expected, detail = "") => {
  const ok = actual === expected;
  if (ok) pass++;
  else fail++;
  console.log(
    `${ok ? "PASS " : "FAIL "} ${id} — got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}${detail ? ` [${detail}]` : ""}`,
  );
};

const ARVO = { id: "p-arvo", name: "Arvo Platform" };
const KOWA = { id: "p-kowa", name: "Kowa Platform" };
const OMNI = { id: "p-omni", name: "Omni Note" };
const RETRO = { id: "p-retro", name: "Retro Board", archived: true };
const NONE = undefined;

/* ── R1 (spec §Approved project-matching rules): a clear request suggests ───── */
eq(
  "R1a a name plus a work verb suggests that project",
  suggestProject("Let's improve ArVO's Builder architecture.", [ARVO, KOWA, OMNI]),
  "p-arvo",
);
eq(
  "R1b a bare work verb with no project reference stays Unassigned",
  suggestProject("Improve the error handling in the queue worker.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R1c a general question stays Unassigned",
  suggestProject("Explain how OAuth authentication works.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R1d a name with no work intent stays Unassigned",
  suggestProject("What is Arvo?", [ARVO, KOWA, OMNI]),
  NONE,
);

/* ── R2 (spec §Work-intent requirement): the nine approved verbs ───────────── */
const verbs = [
  ["Improve", "Improve Arvo's onboarding copy."],
  ["Fix", "Fix the Arvo sync bug."],
  ["Build", "Build a search index for Arvo."],
  ["Add", "Add a memory panel to Arvo."],
  ["Refactor", "Refactor Arvo's routing layer."],
  ["Debug", "Debug the Arvo stream."],
  ["Review", "Review the Arvo release notes."],
  ["Ship", "Ship Arvo's first demo."],
  ["Clean up", "Clean up the Arvo styles."],
];
for (const [verb, prompt] of verbs)
  eq(`R2a "${verb}" counts as work intent`, suggestProject(prompt, [ARVO, KOWA, OMNI]), "p-arvo");
const inflections = [
  "We should improve Arvo's builder today.",
  "Fixing the Arvo sync bug.",
  "Built a better Arvo onboarding.",
  "Adds a memory panel to Arvo.",
  "Refactored Arvo's routing layer.",
  "Debugged the Arvo stream.",
  "Reviewing the Arvo release notes.",
  "Shipped Arvo's first demo.",
  "Cleaned up the Arvo styles.",
];
for (const prompt of inflections)
  eq(
    `R2b inflected intent still qualifies: "${prompt}"`,
    suggestProject(prompt, [ARVO, KOWA, OMNI]),
    "p-arvo",
  );
eq(
  "R2c intent in another sentence does not qualify this one",
  suggestProject("Improve the login flow. Also, what is Arvo?", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R2d intent and reference in the same sentence do qualify",
  suggestProject("Arvo needs attention. Improve Arvo's builder.", [ARVO, KOWA, OMNI]),
  "p-arvo",
);

/* ── R3 (spec §Approved project-matching rules): normalization ─────────────── */
eq(
  "R3a matching is case-insensitive",
  suggestProject("improve arvo's builder architecture.", [ARVO, KOWA, OMNI]),
  "p-arvo",
);
eq(
  "R3b a straight apostrophe is ignored",
  suggestProject("Fix ARVO's sync.", [ARVO, KOWA, OMNI]),
  "p-arvo",
);
eq(
  "R3c a typographic apostrophe is ignored",
  suggestProject("Fix Arvo’s sync.", [ARVO, KOWA, OMNI]),
  "p-arvo",
);
eq(
  "R3d a plural possessive name is ignored too",
  suggestProject("Review the Arvo platform rollout.", [ARVO, KOWA, OMNI]),
  "p-arvo",
);

/* ── R4 (spec: generic/shared tokens must not match) ───────────────────────── */
eq(
  "R4a a word shared by two project names is never distinctive",
  suggestProject("Build the platform.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R4b a generic word in a project name does not match on its own",
  suggestProject("Build the platform.", [ARVO]),
  NONE,
);
eq(
  "R4c a shared token plus a distinctive one still resolves",
  suggestProject("Ship the platform for Arvo.", [ARVO, KOWA, OMNI]),
  "p-arvo",
);
eq(
  "R4d a project whose whole name is generic can never be suggested",
  suggestProject("Improve the project.", [{ id: "p-gen", name: "Project" }]),
  NONE,
);

/* ── R5 (spec: exactly one unambiguous active project) ─────────────────────── */
eq(
  "R5a two qualifying projects in one sentence stay Unassigned",
  suggestProject("Improve Arvo and Omni.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R5b two qualifying projects across sentences stay Unassigned",
  suggestProject("Improve Arvo. Then fix Omni.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R5c one qualifying project among many resolves",
  suggestProject("Add a pin to Omni Note.", [ARVO, KOWA, OMNI]),
  "p-omni",
);
eq(
  "R5d an empty project list stays Unassigned",
  suggestProject("Improve Arvo's builder.", []),
  NONE,
);

/* ── R6 (spec §Archived projects): excluded from automatic detection ───────── */
eq(
  "R6a an archived project is never suggested",
  suggestProject("Improve Retro Board.", [ARVO, KOWA, OMNI, RETRO]),
  NONE,
);
eq(
  "R6b an archived project does not create ambiguity for a live one",
  suggestProject("Improve Retro Board and Arvo.", [ARVO, KOWA, OMNI, RETRO]),
  "p-arvo",
);

/* ── R7 (spec: comparison / block-list cases) ─────────────────────────────── */
eq(
  "R7a compare-with stays Unassigned",
  suggestProject("Compare ArVO's architecture with how other AI tools handle memory.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R7b comparing two named projects stays Unassigned",
  suggestProject("Compare ArVO and Kowa.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R7c versus stays Unassigned",
  suggestProject("Fix Arvo versus Kowa shipping order.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R7d vs. stays Unassigned",
  suggestProject("Improve Arvo vs. the rest.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R7e how other stays Unassigned",
  suggestProject("Show how other tools improve Arvo.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R7f like the stays Unassigned",
  suggestProject("Refactor Arvo like the old editor.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R7g examples of stays Unassigned",
  suggestProject("Give me examples of Arvo dashboards.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R7h a blocked sentence does not suppress a clean one elsewhere",
  suggestProject("Compare Arvo with Kowa. Also, fix Arvo's sync.", [ARVO, KOWA, OMNI]),
  "p-arvo",
);

/* ── R8 (spec §Matching rules): names only, never descriptions ────────────── */
eq(
  "R8a a word that only appears in the description is not a match",
  suggestProject("Build the memory layer.", [{ id: "p-arvo", name: "Arvo Platform", description: "Memory-first workspace" }]),
  NONE,
);
eq(
  "R8b a category word is not a match",
  suggestProject("Improve productivity.", [{ id: "p-arvo", name: "Arvo Platform", category: "productivity" }]),
  NONE,
);

/* ── R9 (spec §Work-intent requirement): no unrestricted classifier ───────── */
eq(
  "R9a a verb outside the approved vocabulary does not qualify",
  suggestProject("Wonder about Arvo's architecture.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R9b a substring of a longer word is not a verb",
  suggestProject("I like the additive on Arvo.", [ARVO, KOWA, OMNI]),
  NONE,
);
eq(
  "R9c a blank prompt suggests nothing",
  suggestProject("   ", [ARVO, KOWA, OMNI]),
  NONE,
);

console.log(`\nUNIT-INTENT: ${pass}/${pass + fail} pass`);
process.exit(fail ? 1 : 0);
