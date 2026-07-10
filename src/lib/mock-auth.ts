// Mock auth + onboarding persistence layer (localStorage)

const KEY = "arvo.auth";
const ONB = "arvo.onboarding";

export type MockUser = {
  email: string;
  name: string;
  createdAt: string;
  verified: boolean;
  onboarded: boolean;
};

export type OnboardingState = {
  step: number;
  role?: string;
  goals: string[];
  connections: Record<string, boolean>;
  bio: { working?: string; goal?: string; notes?: string };
  workspace: { name?: string; description?: string; icon?: string; template?: string };
};

export const defaultOnboarding = (): OnboardingState => ({
  step: 1,
  goals: [],
  connections: {},
  bio: {},
  workspace: { icon: "🚀", template: "blank" },
});

const safe = () => typeof window !== "undefined";

export const auth = {
  get(): MockUser | null {
    if (!safe()) return null;
    try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
  },
  set(u: MockUser) {
    if (!safe()) return;
    localStorage.setItem(KEY, JSON.stringify(u));
  },
  clear() {
    if (!safe()) return;
    // Preserve onboarding completion state across logouts (per TASK 003.1)
    localStorage.removeItem(KEY);
  },
  hardReset() {
    if (!safe()) return;
    localStorage.removeItem(KEY);
    localStorage.removeItem(ONB);
  },
  signUp(email: string, name: string): MockUser {
    const u: MockUser = { email, name, createdAt: new Date().toISOString(), verified: false, onboarded: false };
    this.set(u);
    return u;
  },
  signIn(email: string): MockUser {
    const existing = this.get();
    const u: MockUser = existing && existing.email === email
      ? existing
      : { email, name: email.split("@")[0], createdAt: new Date().toISOString(), verified: true, onboarded: true };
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
    if (!safe()) return defaultOnboarding();
    try { return { ...defaultOnboarding(), ...JSON.parse(localStorage.getItem(ONB) || "{}") }; }
    catch { return defaultOnboarding(); }
  },
  set(s: OnboardingState) {
    if (!safe()) return;
    localStorage.setItem(ONB, JSON.stringify(s));
  },
  reset() { if (safe()) localStorage.removeItem(ONB); },
};

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
