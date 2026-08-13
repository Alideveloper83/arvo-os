import { readJSON, remove, writeJSON } from "../persistence/storage";
import { storageKeys } from "../persistence/storage-keys";
import type { MockUser, OnboardingState } from "./auth-types";

export const defaultOnboarding = (): OnboardingState => ({
  step: 1,
  goals: [],
  connections: {},
  bio: {},
  workspace: { icon: "🚀", template: "blank" },
});

export const authStorage = {
  readUser: () => readJSON<MockUser | null>(storageKeys.auth, null),
  writeUser: (u: MockUser) => writeJSON(storageKeys.auth, u),
  clearUser: () => remove(storageKeys.auth),
  readOnboarding: (): OnboardingState => ({
    ...defaultOnboarding(),
    ...readJSON<Partial<OnboardingState>>(storageKeys.onboarding, {}),
  }),
  writeOnboarding: (s: OnboardingState) => writeJSON(storageKeys.onboarding, s),
  clearOnboarding: () => remove(storageKeys.onboarding),
};
