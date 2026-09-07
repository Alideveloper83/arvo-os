export { ROLE_CONFIGS, TOOLS, getGoalsForRoles, getRoleConfig, getTemplatesForRoles, getToolsForRoles } from "./config";
export { OnboardingLayout, ONBOARDING_STEPS, StepHeader, useStepState } from "./components/OnboardingLayout";
export { PreferenceCard, RecommendedLabel, RoleCard, SelectableCard } from "./components/OnboardingCards";
export { useOnboardingState } from "./hooks/use-onboarding-state";
export type { AiPreference, OnboardingGoal, OnboardingRoleId, OnboardingTemplate, OnboardingTool, RoleConfig } from "./types";