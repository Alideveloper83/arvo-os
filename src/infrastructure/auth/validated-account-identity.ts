import { getSupabaseClient } from "./supabase-client";
import { currentAccountRuntimeGeneration, isCurrentAccountRuntimeGeneration, subscribeAccountRuntimeGeneration } from "./account-generation";

/** A user identity confirmed by Supabase for one in-memory account generation. */
export interface ValidatedAccountIdentity {
  readonly userId: string;
  readonly generation: number;
}

export type ValidatedIdentityResult =
  | { ok: true; value: ValidatedAccountIdentity }
  | { ok: false; error: { message: string; code?: string } };

let cachedIdentity: ValidatedAccountIdentity | null = null;
let pendingIdentity: { generation: number; promise: Promise<ValidatedIdentityResult> } | null = null;

subscribeAccountRuntimeGeneration(() => {
  cachedIdentity = null;
  pendingIdentity = null;
});

function unavailable(message: string, code?: string): ValidatedIdentityResult {
  return { ok: false, error: { message, ...(code ? { code } : {}) } };
}

/**
 * Validate the current Supabase user once per account generation. This cache is
 * memory-only and is cleared whenever the auth provider changes account scope.
 */
export function getValidatedAccountIdentity(): Promise<ValidatedIdentityResult> {
  const generation = currentAccountRuntimeGeneration();
  if (cachedIdentity?.generation === generation) {
    return Promise.resolve({ ok: true, value: cachedIdentity });
  }
  if (pendingIdentity?.generation === generation) return pendingIdentity.promise;

  const promise = (async (): Promise<ValidatedIdentityResult> => {
    try {
      const { data, error } = await getSupabaseClient().auth.getUser();
      if (error) return unavailable(error.message, error.code);
      const userId = data.user?.id;
      if (!userId) return unavailable("You must be signed in to access the account profile.", "profile_auth_required");
      if (!isCurrentAccountRuntimeGeneration(generation)) {
        return unavailable("The authenticated account changed while it was being verified.", "account_changed");
      }
      const identity = Object.freeze({ userId, generation });
      cachedIdentity = identity;
      return { ok: true, value: identity };
    } catch (error) {
      return unavailable(error instanceof Error ? error.message : "Could not verify the signed-in account.");
    } finally {
      if (pendingIdentity?.generation === generation) pendingIdentity = null;
    }
  })();
  pendingIdentity = { generation, promise };
  return promise;
}

export function isValidatedAccountIdentityCurrent(identity: ValidatedAccountIdentity): boolean {
  return identity.generation === currentAccountRuntimeGeneration()
    && isCurrentAccountRuntimeGeneration(identity.generation)
    && cachedIdentity?.userId === identity.userId
    && cachedIdentity.generation === identity.generation;
}
