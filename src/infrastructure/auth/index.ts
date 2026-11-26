export { onboarding, defaultOnboarding, normalizeOnboarding } from "./auth-storage";
export type { OnboardingState } from "./auth-storage";
export { createSupabaseClient, getSupabaseClient, isSupabaseClientInitialized, setSupabaseClientForTests } from "./supabase-client";
export { createAuthService, createUnavailableAuthService } from "./supabase-auth";
export { diagnoseSupabaseConfig, isSupabaseConfigurationError, readSupabaseConfig, SupabaseConfigurationError } from "./supabase-config";
export type { SupabaseConfigDiagnostics, SupabasePublicConfig } from "./supabase-config";
export type {
  AuthProviderError,
  AuthResult,
  AuthService,
  AuthSession,
  AuthSignupResult,
  AuthSessionState,
  AuthenticatedIdentity,
} from "./supabase-types";

import { getSupabaseClient } from "./supabase-client";
import { createAuthService, createUnavailableAuthService } from "./supabase-auth";
import { SupabaseConfigurationError } from "./supabase-config";
import type { AuthService } from "./supabase-types";

let supabaseAuth: AuthService | null = null;

/** Lazy provider boundary. Missing configuration fails explicitly on first use. */
export function getSupabaseAuth(): AuthService {
  if (supabaseAuth) return supabaseAuth;
  try {
    supabaseAuth = createAuthService(getSupabaseClient());
  } catch (error) {
    if (!(error instanceof SupabaseConfigurationError)) throw error;
    supabaseAuth = createUnavailableAuthService({ message: error.message, code: error.code });
  }
  return supabaseAuth;
}
export { resetAccountScopedRuntime, getAccountRuntimeGeneration, isAccountRuntimeGenerationCurrent } from "./account-runtime";
export { AuthSessionProvider, useAuthSession } from "./auth-session";
