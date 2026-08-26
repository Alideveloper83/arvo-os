/**
 * Public API for the Workspace domain.
 *
 * Only the screen is needed by the router. `initialConversations` and
 * `Conversation` are exported for `app/read-models/workspace.read-model.ts`,
 * which is how search surfaces reach conversations; the rest of the workspace
 * dataset, its types, hooks and panels stay internal.
 */
export { WorkspaceScreen } from "./components/WorkspaceScreen";

export { initialConversations } from "./data/workspace.mock";
export type { Conversation } from "./types/workspace.types";
