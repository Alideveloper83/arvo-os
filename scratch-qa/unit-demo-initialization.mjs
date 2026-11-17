import fs from "node:fs";

const read = (relative) => fs.readFileSync(new URL(relative, import.meta.url), "utf8");

const projectRegistry = read("../src/domains/projects/state/project-registry.ts");
const notificationStore = read("../src/domains/notifications/state/notification-store.ts");
const conversationStore = read("../src/domains/workspace/state/conversation-store.ts");
const onboardingScreens = read("../src/domains/onboarding/components/OnboardingScreens.tsx");
const identityStore = read("../src/shared/state/identity.ts");
const identityHook = read("../src/shared/hooks/use-identity.ts");

const checks = [
  ["project fresh state is empty", projectRegistry.includes("assembleRegistry([], emptyEntities())")],
  ["notification fresh state is empty", notificationStore.includes("notifications = []")],
  ["conversation fresh state is empty", conversationStore.includes("const serverSnapshot: Conversation[] = []") && conversationStore.includes("function seedChats(): Conversation[] {\n  return [];\n}")],
  ["project seed modules are not adopted by the registry", !projectRegistry.includes("seedTasks") && !projectRegistry.includes("seedKnowledge") && !projectRegistry.includes("seedMemory") && !projectRegistry.includes("seedAgents")],
  ["notification fixture is not adopted by the store", !notificationStore.includes("initialNotifications.map")],
  ["conversation fixture is not adopted by the store", !conversationStore.includes("initialConversations.map")],
  ["project migration has no fresh demo fallback", !projectRegistry.includes("initialProjects") && !projectRegistry.includes("Arvo Platform")],
  ["onboarding does not write the legacy mock account", !onboardingScreens.includes("auth.markOnboarded")],
  ["identity has no demo-name fallback", !identityStore.includes("Alex Karpov") && !identityHook.includes("alex@arvo.dev")],
];

for (const [label, passed] of checks) {
  if (!passed) throw new Error(`FAIL ${label}`);
  console.log(`PASS ${label}`);
}

console.log(`UNIT-DEMO-INITIALIZATION: ${checks.length}/${checks.length} pass`);
