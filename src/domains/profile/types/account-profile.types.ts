export const ACCOUNT_PROFILE_PROVIDERS = ["email", "google", "github", "unknown"] as const;
export type AccountProfileProvider = (typeof ACCOUNT_PROFILE_PROVIDERS)[number];

export type AccountProfileOnboardingStatus = "incomplete" | "completed";
export type AccountDeletionStatus = "active" | "pending";

export interface AccountProfile {
  id: string;
  fullName: string | null;
  countryName: string | null;
  countryCode: string | null;
  signupProvider: AccountProfileProvider;
  onboardingStatus: AccountProfileOnboardingStatus;
  ageDeclaredAt: string | null;
  termsVersion: string | null;
  privacyPolicyVersion: string | null;
  legalAcceptedAt: string | null;
  deletionStatus: AccountDeletionStatus;
  scheduledDeletionAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AccountProfilePatch {
  fullName?: string | null;
  countryName?: string | null;
  countryCode?: string | null;
}

export interface AccountProfileCreationInput {
  fullName?: string | null;
}

export interface SignupProfileInput {
  fullName: string | null;
  signupProvider: Exclude<AccountProfileProvider, "unknown">;
  ageDeclaredAt: string | null;
  termsVersion: string;
  privacyPolicyVersion: string;
  legalAcceptedAt: string;
}

export type AccountProfileResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: { message: string; code?: string } };
