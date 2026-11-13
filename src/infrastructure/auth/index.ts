export { auth, onboarding, defaultOnboarding } from "./auth";
export { normalizeOnboarding } from "./auth-storage";
export type { MockUser, OnboardingState } from "./auth-types";
export { sleep } from "./auth-utils";
export { createSupabaseClient, getSupabaseClient, isSupabaseClientInitialized, setSupabaseClientForTests } from "./supabase-client";
export { createAuthService } from "./supabase-auth";
export { diagnoseSupabaseConfig, readSupabaseConfig, SupabaseConfigurationError } from "./supabase-config";
export type { SupabaseConfigDiagnostics, SupabasePublicConfig } from "./supabase-config";
export type {
  AuthProviderError,
  AuthResult,
  AuthService,
  AuthSession,
  AuthSessionState,
  AuthenticatedIdentity,
} from "./supabase-types";

import { getSupabaseClient } from "./supabase-client";
import { createAuthService } from "./supabase-auth";
import type { AuthService } from "./supabase-types";

let supabaseAuth: AuthService | null = null;

/** Lazy provider boundary. Missing configuration fails explicitly on first use. */
export function getSupabaseAuth(): AuthService {
  return supabaseAuth ??= createAuthService(getSupabaseClient());
}
export { resetAccountScopedRuntime, getAccountRuntimeGeneration, isAccountRuntimeGenerationCurrent } from "./account-runtime";
export { AuthSessionProvider, useAuthSession } from "./auth-session";
