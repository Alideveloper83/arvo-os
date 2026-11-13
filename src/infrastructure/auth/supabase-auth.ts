import type { AuthChangeEvent, SupabaseClient } from "@supabase/supabase-js";
import type { AuthProviderError, AuthResult, AuthService, AuthSession, AuthSessionState, AuthenticatedIdentity } from "./supabase-types";
import type { Session } from "@supabase/supabase-js";

function providerError(error: { message?: string; code?: string; status?: number } | null | undefined): AuthProviderError {
  return {
    message: error?.message || "The authentication provider rejected the request.",
    ...(error?.code ? { code: error.code } : {}),
    ...(typeof error?.status === "number" ? { status: error.status } : {}),
  };
}

function identityFromSession(session: Session): AuthenticatedIdentity {
  const user = session.user;
  const displayName = typeof user.user_metadata?.display_name === "string"
    ? user.user_metadata.display_name
    : typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null;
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

export function createAuthService(client: SupabaseClient): AuthService {
  let state: AuthSessionState = { status: "loading", session: null, error: null };
  let signOutInFlight: Promise<AuthResult<void>> | null = null;
  let authEventVersion = 0;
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

  const getSession = async (): Promise<AuthResult<AuthSession | null>> => {
    const requestEventVersion = authEventVersion;
    emit({ ...state, status: "loading", error: null });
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
  };

  return {
    getSession,
    subscribe(listener) {
      listeners.add(listener);
      listener(state);
      const { data } = client.auth.onAuthStateChange((_event: AuthChangeEvent, session) => {
        authEventVersion += 1;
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
      return success(next.session);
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
