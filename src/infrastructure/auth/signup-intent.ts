
export const SIGNUP_INTENT_STORAGE_KEY = "arvo:signup-intent:v1";
export const SIGNUP_INTENT_TTL_MS = 10 * 60 * 1000;

export type SignupMethod = "email" | "google" | "github";

export interface SignupIntentInput {
  method: SignupMethod;
  fullName?: string | null;
  termsVersion: string;
  privacyVersion: string;
  acceptedAt?: string;
}

export interface SignupIntent extends SignupIntentInput {
  fullName: string | null;
  acceptedAt: string;
  expiresAt: string;
}

export type SignupIntentResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function failure<T>(error: string): SignupIntentResult<T> {
  return { ok: false, error };
}

export function validateSignupIntent(value: unknown, now = Date.now()): SignupIntentResult<SignupIntent> {
  if (!value || typeof value !== "object") return failure("Signup consent is missing or invalid.");
  const candidate = value as Partial<SignupIntent>;
  if (candidate.method !== "email" && candidate.method !== "google" && candidate.method !== "github") return failure("Signup method is invalid.");
  if (candidate.method === "email" && (typeof candidate.fullName !== "string" || !candidate.fullName.trim())) return failure("Full name is required.");
  if (typeof candidate.termsVersion !== "string" || !candidate.termsVersion.trim()) return failure("Terms acceptance is required.");
  if (typeof candidate.privacyVersion !== "string" || !candidate.privacyVersion.trim()) return failure("Privacy Policy acceptance is required.");
  if (typeof candidate.acceptedAt !== "string" || !Number.isFinite(Date.parse(candidate.acceptedAt))) return failure("Consent timestamp is invalid.");
  const acceptedAt = Date.parse(candidate.acceptedAt);
  if (acceptedAt > now + 60_000 || now - acceptedAt > SIGNUP_INTENT_TTL_MS) return failure("Signup consent has expired.");
  const expiresAt = typeof candidate.expiresAt === "string" ? Date.parse(candidate.expiresAt) : NaN;
  if (!Number.isFinite(expiresAt) || expiresAt < now) return failure("Signup consent has expired.");
  const fullName = typeof candidate.fullName === "string" ? candidate.fullName.trim() || null : null;
  return {
    ok: true,
    value: {
      method: candidate.method,
      fullName,
      termsVersion: candidate.termsVersion.trim(),
      privacyVersion: candidate.privacyVersion.trim(),
      acceptedAt: new Date(acceptedAt).toISOString(),
      expiresAt: new Date(expiresAt).toISOString(),
    },
  };
}

export function createSignupIntent(input: SignupIntentInput, now = Date.now()): SignupIntentResult<SignupIntent> {
  return validateSignupIntent({ ...input, acceptedAt: input.acceptedAt ?? new Date(now).toISOString(), expiresAt: new Date(now + SIGNUP_INTENT_TTL_MS).toISOString() }, now);
}

export function writeSignupIntent(intent: SignupIntent): SignupIntentResult<void> {
  const valid = validateSignupIntent(intent);
  if (!valid.ok) return valid;
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return failure("This browser cannot preserve signup consent for OAuth.");
    window.sessionStorage.setItem(SIGNUP_INTENT_STORAGE_KEY, JSON.stringify(valid.value));
    return { ok: true, value: undefined };
  } catch {
    return failure("This browser cannot preserve signup consent for OAuth.");
  }
}

export function readSignupIntent(now = Date.now()): SignupIntentResult<SignupIntent> {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return failure("Signup consent is unavailable in this browser.");
    const raw = window.sessionStorage.getItem(SIGNUP_INTENT_STORAGE_KEY);
    if (!raw) return failure("Signup consent was not preserved. Return to signup and try again.");
    const result = validateSignupIntent(JSON.parse(raw), now);
    if (!result.ok) window.sessionStorage.removeItem(SIGNUP_INTENT_STORAGE_KEY);
    return result;
  } catch {
    return failure("Signup consent could not be read safely.");
  }
}

export function clearSignupIntent(): void {
  try { window.sessionStorage.removeItem(SIGNUP_INTENT_STORAGE_KEY); } catch { /* unavailable storage is handled by the caller */ }
}
