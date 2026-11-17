import { timeAgo } from "@/shared/utils/time";

/** Live ISO timestamps render as relative labels; legacy seed strings ("2m ago") stay verbatim. */
export function formatConversationTime(value: string): string {
  if (!value.includes("T") || Number.isNaN(Date.parse(value))) return value;
  return timeAgo(value);
}
