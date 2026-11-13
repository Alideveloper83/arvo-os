import fs from "node:fs";

const read = (relative) => fs.readFileSync(new URL(relative, import.meta.url), "utf8");

const projectRegistry = read("../src/domains/projects/state/project-registry.ts");
const notificationStore = read("../src/domains/notifications/state/notification-store.ts");
const conversationStore = read("../src/domains/workspace/state/conversation-store.ts");

const checks = [
  ["project fresh state is empty", projectRegistry.includes("assembleRegistry([], emptyEntities())")],
  ["notification fresh state is empty", notificationStore.includes("notifications = []")],
  ["conversation fresh state is empty", conversationStore.includes("const serverSnapshot: Conversation[] = []") && conversationStore.includes("function seedChats(): Conversation[] {\n  return [];\n}")],
  ["project seed modules are not adopted by the registry", !projectRegistry.includes("seedTasks") && !projectRegistry.includes("seedKnowledge") && !projectRegistry.includes("seedMemory") && !projectRegistry.includes("seedAgents")],
  ["notification fixture is not adopted by the store", !notificationStore.includes("initialNotifications.map")],
  ["conversation fixture is not adopted by the store", !conversationStore.includes("initialConversations.map")],
];

for (const [label, passed] of checks) {
  if (!passed) throw new Error(`FAIL ${label}`);
  console.log(`PASS ${label}`);
}

console.log(`UNIT-DEMO-INITIALIZATION: ${checks.length}/${checks.length} pass`);
