export type MockUser = {
  email: string;
  name: string;
  createdAt: string;
  verified: boolean;
  onboarded: boolean;
};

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
