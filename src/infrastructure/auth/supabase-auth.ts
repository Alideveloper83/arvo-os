import type { AuthChangeEvent, SupabaseClient } from "@supabase/supabase-js";
import type { AuthProviderError, AuthResult, AuthService, AuthSession, AuthSessionState, AuthenticatedIdentity, AuthSignupResult } from "./supabase-types";
import type { Session } from "@supabase/supabase-js";
import { resolveOAuthDisplayName } from "./oauth-name";

function providerError(error: { message?: string; code?: string; status?: number } | null | undefined): AuthProviderError {
  return {
    message: error?.message || "The authentication provider rejected the request.",
    ...(error?.code ? { code: error.code } : {}),
    ...(typeof error?.status === "number" ? { status: error.status } : {}),
  };
}

function identityFromSession(session: Session): AuthenticatedIdentity {
  const user = session.user;
  const provider = typeof user.app_metadata?.provider === "string" ? user.app_metadata.provider : "email";
  const displayName = resolveOAuthDisplayName(provider === "google" || provider === "github" ? provider : "email", user.user_metadata);
  return {
    id: user.id,
    email: user.email ?? null,
    emailVerified: Boolean(user.email_confirmed_at),
    displayName,
  };
}

function sessionFromProvider(session: Session | null): AuthSession | null {
  if (!session) return null;
  return {
    identity: identityFromSession(session),
    expiresAt: session.expires_at ?? null,
  };
}

function success<T>(value: T): AuthResult<T> { return { ok: true, value }; }
function failure<T>(error: AuthProviderError): AuthResult<T> { return { ok: false, error }; }

const SESSION_REUSE_SKEW_SECONDS = 60;

function sessionCanBeReused(session: AuthSessionState["session"]): session is NonNullable<AuthSessionState["session"]> {
  return session !== null
    && session.expiresAt !== null
    && session.expiresAt > Math.floor(Date.now() / 1000) + SESSION_REUSE_SKEW_SECONDS;
}

export function createAuthService(client: SupabaseClient): AuthService {
  let state: AuthSessionState = { status: "loading", session: null, error: null };
  let signOutInFlight: Promise<AuthResult<void>> | null = null;
  let getSessionInFlight: Promise<AuthResult<AuthSession | null>> | null = null;
  let authEventVersion = 0;
  let passwordRecoverySession = false;
  const listeners = new Set<(next: AuthSessionState) => void>();
  const emit = (next: AuthSessionState) => {
    state = next;
    listeners.forEach((listener) => listener(state));
  };
  const apply = (session: Session | null, error: AuthProviderError | null = null): AuthSessionState => ({
    status: session ? "signed-in" : "signed-out",
    session: sessionFromProvider(session),
    error,
  });

  const getSession = (): Promise<AuthResult<AuthSession | null>> => {
    // The provider state is kept current by Supabase auth events. Reuse it while
    // the access token is safely away from expiry instead of emitting `loading`
    // and unmounting the protected shell on every client-side route transition.
    if (state.status === "signed-in" && sessionCanBeReused(state.session)) {
      return Promise.resolve(success(state.session));
    }
    if (getSessionInFlight) return getSessionInFlight;

    const requestEventVersion = authEventVersion;
    emit({ ...state, status: "loading", error: null });
    const request = (async (): Promise<AuthResult<AuthSession | null>> => {
      const { data, error } = await client.auth.getSession();
      if (authEventVersion !== requestEventVersion) return success(state.session);
      if (error) {
        const issue = providerError(error);
        emit(apply(null, issue));
        return failure(issue);
      }
      const next = apply(data.session);
      emit(next);
      return success(next.session);
    })();
    const tracked = request.finally(() => {
      if (getSessionInFlight === tracked) getSessionInFlight = null;
    });
    getSessionInFlight = tracked;
    return tracked;
  };

  return {
    getSession,
    subscribe(listener) {
      listeners.add(listener);
      listener(state);
      const { data } = client.auth.onAuthStateChange((event: AuthChangeEvent, session) => {
        authEventVersion += 1;
        if (event === "PASSWORD_RECOVERY") passwordRecoverySession = Boolean(session);
        else if (event === "SIGNED_IN" || event === "SIGNED_OUT") passwordRecoverySession = false;
        emit(apply(session));
      });
      return () => {
        listeners.delete(listener);
        data.subscription.unsubscribe();
      };
    },
    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) return failure(providerError(error));
      const next = apply(data.session);
      emit(next);
      return success(next.session);
    },
    async signUp(email, password, displayName, emailRedirectTo) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          ...(displayName ? { data: { display_name: displayName } } : {}),
          ...(emailRedirectTo ? { emailRedirectTo } : {}),
        },
      });
      if (error) return failure(providerError(error));
      const next = apply(data.session);
      emit(next);
      return success<AuthSignupResult>({ session: next.session, userCreated: Boolean(data.user && (!Array.isArray(data.user.identities) || data.user.identities.length > 0)) });
    },
    async signOut() {
      if (signOutInFlight) return signOutInFlight;
      signOutInFlight = (async () => {
      const previous = state;
      emit({ ...state, status: "signing-out", error: null });
      const { error } = await client.auth.signOut();
      if (error) {
        const issue = providerError(error);
        emit({ ...previous, error: issue });
        return failure(issue);
      }
      emit(apply(null));
      return success(undefined);
      })();
      try {
        return await signOutInFlight;
      } finally {
        signOutInFlight = null;
      }
    },
    async signOutLocal() {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) return failure(providerError(error));
      passwordRecoverySession = false;
      emit(apply(null));
      return success(undefined);
    },
    async signInWithOAuth(provider, redirectTo) {
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: redirectTo ? { redirectTo } : undefined,
      });
      return error ? failure(providerError(error)) : success(null);
    },
    async requestPasswordReset(email, redirectTo) {
      const { error } = await client.auth.resetPasswordForEmail(email, redirectTo ? { redirectTo } : undefined);
      return error ? failure(providerError(error)) : success(undefined);
    },
    async resendVerification(email, emailRedirectTo) {
      const { error } = await client.auth.resend({
        type: "signup",
        email,
        options: emailRedirectTo ? { emailRedirectTo } : undefined,
      });
      return error ? failure(providerError(error)) : success(undefined);
    },
    isPasswordRecoverySession() {
      return passwordRecoverySession;
    },
    async updatePassword(password) {
      const { error } = await client.auth.updateUser({ password });
      if (error) return failure(providerError(error));
      passwordRecoverySession = false;
      return success(undefined);
    },
    async refreshSession() {
      const { data, error } = await client.auth.refreshSession();
      if (error) {
        const issue = providerError(error);
        emit(apply(null, issue));
        return failure(issue);
      }
      const next = apply(data.session);
      emit(next);
      return success(next.session);
    },
  };
}

/**
 * Public routes remain usable when deployment configuration is absent. The
 * unavailable service preserves the AuthService contract while ensuring no
 * Supabase client is created and every operation returns the same typed error.
 */
export function createUnavailableAuthService(error: AuthProviderError): AuthService {
  const unavailable = async <T>(): Promise<AuthResult<T>> => failure(error);
  const state: AuthSessionState = { status: "signed-out", session: null, error };
  return {
    getSession: () => unavailable<AuthSession | null>(),
    subscribe(listener) {
      listener(state);
      return () => {};
    },
    signIn: () => unavailable<AuthSession | null>(),
    signUp: () => unavailable<AuthSignupResult>(),
    signOut: () => unavailable<void>(),
    signOutLocal: () => unavailable<void>(),
    signInWithOAuth: () => unavailable<null>(),
    requestPasswordReset: () => unavailable<void>(),
    resendVerification: () => unavailable<void>(),
    isPasswordRecoverySession: () => false,
    updatePassword: () => unavailable<void>(),
    refreshSession: () => unavailable<AuthSession | null>(),
  };
}
