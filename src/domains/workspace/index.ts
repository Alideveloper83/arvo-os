/**
 * Public API for the Workspace domain.
 *
 * The screen is what the router needs; the two conversation actions below are
 * what the Home composer and the command palette need — both start a real chat
 * and hand the first reply over to the thread, so the contract has to cross the
 * boundary. Nothing else does: search surfaces reach conversations through
 * `app/read-models/workspace.read-model.ts`, which is backed by the domain's
 * authoritative conversation store — `initialConversations` is deliberately not
 * exported so no component can read the raw seed dataset.
 */
export { WorkspaceScreen } from "./components/WorkspaceScreen";

export {
  createConversation,
  stagePromptHandoff,
  type NewConversationInput,
  type PromptHandoff,
} from "./state/conversation-store";

export type { Conversation } from "./types/workspace.types";
