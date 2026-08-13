import { authStorage, defaultOnboarding } from "./auth-storage";
import type { MockUser, OnboardingState } from "./auth-types";

export type { MockUser, OnboardingState };
export { defaultOnboarding };

/**
 * Mock authentication service. Behaviour is intentionally identical to the
 * previous `src/lib/mock-auth.ts`: onboarding state survives logout, and only
 * `hardReset()` wipes everything.
 */
export const auth = {
  get(): MockUser | null {
    return authStorage.readUser();
  },
  set(u: MockUser) {
    authStorage.writeUser(u);
  },
  clear() {
    // Preserve onboarding completion state across logouts (per TASK 003.1)
    authStorage.clearUser();
  },
  hardReset() {
    authStorage.clearUser();
    authStorage.clearOnboarding();
  },
  signUp(email: string, name: string): MockUser {
    const u: MockUser = {
      email,
      name,
      createdAt: new Date().toISOString(),
      verified: false,
      onboarded: false,
    };
    this.set(u);
    return u;
  },
  signIn(email: string): MockUser {
    const existing = this.get();
    const u: MockUser =
      existing && existing.email === email
        ? existing
        : {
            email,
            name: email.split("@")[0],
            createdAt: new Date().toISOString(),
            verified: true,
            onboarded: true,
          };
    this.set(u);
    return u;
  },
  markOnboarded() {
    const u = this.get();
    if (u) this.set({ ...u, onboarded: true, verified: true });
  },
};

export const onboarding = {
  get(): OnboardingState {
    return authStorage.readOnboarding();
  },
  set(s: OnboardingState) {
    authStorage.writeOnboarding(s);
  },
  reset() {
    authStorage.clearOnboarding();
  },
};
