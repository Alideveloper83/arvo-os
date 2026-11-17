import { storageKeys } from "@/infrastructure/persistence";

/**
 * Build identity contract between the routes and the Builder domain.
 *
 * `/builder` renders the default build; `/builder/$id` renders a specific one.
 * Build records are not available until a real build provider is connected, but every piece of persisted
 * Builder state is already namespaced per build id, so connecting a real provider
 * for a real per-build fetch later requires no changes outside the domain.
 */
export const DEFAULT_BUILD_ID = "042";

/** Storage key for a piece of build-scoped state. */
export const buildStorageKey = (buildId: string, part: string) =>
  storageKeys.builder(buildId, part);
