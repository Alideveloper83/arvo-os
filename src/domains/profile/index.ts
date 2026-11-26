/**
 * Public API for the Profile domain.
 *
 * Profile is a leaf feature. Its stats builder and `useProfile` hook are
 * internal; pinned projects and portfolio counts arrive via
 * `app/read-models/projects.read-model.ts`.
 */
export { ProfileScreen } from "./components/ProfileScreen";
export {
  completeAccountOnboarding,
  ensureAccountProfile,
  initializeSignupProfile,
  readAccountProfile,
  updateAccountProfile,
} from "./data/account-profile";
export { postAuthDestination } from "./data/post-auth-destination";
export type {
  AccountDeletionStatus,
  AccountProfile,
  AccountProfileCreationInput,
  AccountProfileOnboardingStatus,
  AccountProfilePatch,
  AccountProfileProvider,
  AccountProfileResult,
} from "./types/account-profile.types";
