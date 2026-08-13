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
