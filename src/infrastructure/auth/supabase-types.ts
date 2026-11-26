import type { Provider, Session, User } from "@supabase/supabase-js";

export type AuthStatus = "loading" | "signed-out" | "signed-in" | "signing-out";

export interface AuthenticatedIdentity {
  /** Stable Supabase Auth subject; this is the future record userId. */
  id: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
}

export interface AuthSession {
  identity: AuthenticatedIdentity;
  expiresAt: number | null;
}

export interface AuthSignupResult {
  session: AuthSession | null;
  userCreated: boolean;
}

export interface AuthProviderError {
  message: string;
  code?: string;
  status?: number;
}

export interface AuthSessionState {
  status: AuthStatus;
  session: AuthSession | null;
  error: AuthProviderError | null;
}

export type AuthResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: AuthProviderError };

export interface AuthService {
  getSession(): Promise<AuthResult<AuthSession | null>>;
  subscribe(listener: (state: AuthSessionState) => void): () => void;
  signIn(email: string, password: string): Promise<AuthResult<AuthSession | null>>;
  signUp(email: string, password: string, displayName?: string, emailRedirectTo?: string): Promise<AuthResult<AuthSignupResult>>;
  signOut(): Promise<AuthResult<void>>;
  signOutLocal(): Promise<AuthResult<void>>;
  signInWithOAuth(provider: Provider, redirectTo?: string): Promise<AuthResult<null>>;
  requestPasswordReset(email: string, redirectTo?: string): Promise<AuthResult<void>>;
  resendVerification(email: string, emailRedirectTo?: string): Promise<AuthResult<void>>;
  isPasswordRecoverySession(): boolean;
  updatePassword(password: string): Promise<AuthResult<void>>;
  refreshSession(): Promise<AuthResult<AuthSession | null>>;
}

export type { Provider, Session, User };
