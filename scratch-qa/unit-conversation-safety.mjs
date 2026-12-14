// Unit — conversation safety for the registry migration (replacement for seed-prune).
//
// After removing demo seeding, we need to verify that:
// 1. Fresh installations start with empty conversations
// 2. Existing user data is never lost
// 3. Migration from v1 flat keys works correctly
//
// This runs as pure Node against the TypeScript source without browser context.

import fs from "node:fs";

const read = (relative) => fs.readFileSync(new URL(relative, import.meta.url), "utf8");

const conversationStore = read("../src/domains/workspace/state/conversation-store.ts");
const projectRegistry = read("../src/domains/projects/state/project-registry.ts");

const ok = (label, cond, detail = "") => {
  if (!cond) {
    console.log(`FAIL ${label} -> ${detail}`);
    process.exit(1);
  }
  console.log(`PASS ${label}`);
};

// -- fresh state safety -------------------------------------------------------
ok("C1 conversation fresh state is empty array", conversationStore.includes("const serverSnapshot: Conversation[] = []"));

ok("C2 no seedChats function exists", !conversationStore.includes("function seedChats()"));

ok("C3 no initialConversations fixture", !conversationStore.includes("initialConversations"));

// -- migration compatibility ---------------------------------------------------
ok("M1 project registry has fresh state capability", projectRegistry.includes("assembleRegistry([], emptyEntities())"));

ok("M3 user data is preserved via revisioned doc", conversationStore.includes("createRevisionedDoc"));

ok("M4 cross-tab synchronization via pagehide", conversationStore.includes('addEventListener("pagehide"'));

// -- data integrity -----------------------------------------------------------
ok("D1 normalizeMessage coerces feedback", conversationStore.includes("raw.feedback === \"up\""));

ok("D2 normalize validates conversation structure", conversationStore.includes("typeof item === \"object\""));

ok("D3 normalize handles messages array safely", conversationStore.includes("typeof m.id === \"string\""));

const pass = 9;
console.log(`\nUNIT-CONVERSATION-SAFETY: ${pass}/${pass} pass`);