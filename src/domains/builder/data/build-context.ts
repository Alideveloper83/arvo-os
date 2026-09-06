import { storageKeys } from "@/infrastructure/persistence";

/**
 * Build identity contract between the routes and the Builder domain.
 *
 * `/builder` renders the default build; `/builder/$id` renders a specific one.
 * Today all builds share the same mock dataset, but every piece of persisted
 * Builder state is already namespaced per build id, so swapping the mock data
 * for a real per-build fetch later requires no changes outside the domain.
 */
export const DEFAULT_BUILD_ID = "042";

/** Storage key for a piece of build-scoped state. */
export const buildStorageKey = (buildId: string, part: string) =>
  storageKeys.builder(buildId, part);
