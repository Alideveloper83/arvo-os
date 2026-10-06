import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { defaultOnboarding, onboarding } from "@/infrastructure/auth";
import type { OnboardingState } from "@/infrastructure/auth";
import { getGoalsForRoles } from "../config";

function keepAvailableGoals(next: OnboardingState): OnboardingState {
  const availableGoalIds = new Set(getGoalsForRoles(next.roles).map((goal) => goal.id));
  return { ...next, goals: next.goals.filter((goal) => availableGoalIds.has(goal)) };
}

export function useOnboardingState() {
  const [state, setState] = useState<OnboardingState>(defaultOnboarding());
  const [hydrated, setHydrated] = useState(false);
  const updateState: Dispatch<SetStateAction<OnboardingState>> = (next) => {
    setState((current) => keepAvailableGoals(typeof next === "function" ? next(current) : next));
  };

  useEffect(() => {
    updateState(onboarding.get());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) onboarding.set(state);
  }, [hydrated, state]);

  return { state, setState: updateState, hydrated };
}
