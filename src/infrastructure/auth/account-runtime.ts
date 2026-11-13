import { resetRuntimeState as resetProjectRuntimeState } from "@/domains/projects/state/project-registry";
import { resetNotificationRuntime } from "@/domains/notifications/state/notification-store";
import { resetConversationRuntime } from "@/domains/workspace/state/conversation-store";
import { currentAccountRuntimeGeneration, isCurrentAccountRuntimeGeneration, nextAccountRuntimeGeneration } from "./account-generation";

/** Runtime-only reset. It never reads, removes, or rewrites browser storage. */
export function resetAccountScopedRuntime(): number {
  const next = nextAccountRuntimeGeneration();
  resetProjectRuntimeState();
  resetNotificationRuntime();
  resetConversationRuntime();
  return next;
}

export function getAccountRuntimeGeneration(): number {
  return currentAccountRuntimeGeneration();
}

export function isAccountRuntimeGenerationCurrent(value: number): boolean {
  return isCurrentAccountRuntimeGeneration(value);
}
