import { readJSON, remove, writeJSON } from "../persistence/storage";
import { storageKeys } from "../persistence/storage-keys";

export type OnboardingState = {
  version: 2;
  roles: string[];
  goals: string[];
  tools: string[];
  project: {
    id?: string;
    name: string;
    description: string;
    template: string;
    icon: string;
  };
  aiPreference: "fast" | "balanced" | "quality";
};

const oldGoalIds: Record<string, string> = {
  build: "build-software",
  manage: "manage-projects",
  learn: "learn-skills",
  grow: "grow-business",
  clients: "manage-clients",
  research: "research",
  content: "create-content",
  knowledge: "organize-notes",
};

export const defaultOnboarding = (): OnboardingState => ({
  version: 2,
  roles: [],
  goals: [],
  tools: [],
  project: { name: "", description: "", template: "blank", icon: "🚀" },
  aiPreference: "balanced",
});

export function normalizeOnboarding(raw: unknown): OnboardingState {
  const fallback = defaultOnboarding();
  if (!raw || typeof raw !== "object") return fallback;

  const value = raw as Partial<OnboardingState> & {
    step?: number;
    role?: string;
    connections?: Record<string, boolean>;
    workspace?: Partial<OnboardingState["project"]>;
  };

  if (value.version === 2) {
    return {
      ...fallback,
      ...value,
      roles: Array.isArray(value.roles) ? value.roles : [],
      goals: Array.isArray(value.goals) ? value.goals : [],
      tools: Array.isArray(value.tools) ? value.tools : [],
      project: { ...fallback.project, ...(value.project ?? {}) },
      aiPreference: value.aiPreference ?? fallback.aiPreference,
    };
  }

  const legacyConnections = value.connections ?? {};
  return {
    ...fallback,
    roles: value.role ? [value.role] : [],
    goals: Array.isArray(value.goals) ? value.goals.map((goal) => oldGoalIds[goal] ?? goal) : [],
    tools: Object.keys(legacyConnections).filter((tool) => legacyConnections[tool]),
    project: { ...fallback.project, ...(value.workspace ?? {}) },
  };
}

export const authStorage = {
  readOnboarding: (): OnboardingState => normalizeOnboarding(readJSON<unknown>(storageKeys.onboarding, null)),
  writeOnboarding: (s: OnboardingState) => writeJSON(storageKeys.onboarding, s),
  clearOnboarding: () => remove(storageKeys.onboarding),
};

export const onboarding = {
  get: authStorage.readOnboarding,
  set: authStorage.writeOnboarding,
  clear: authStorage.clearOnboarding,
};
