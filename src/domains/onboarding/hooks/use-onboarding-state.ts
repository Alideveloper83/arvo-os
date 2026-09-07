import { useEffect, useState } from "react";
import { defaultOnboarding, onboarding } from "@/infrastructure/auth";
import type { OnboardingState } from "@/infrastructure/auth";

export function useOnboardingState() {
  const [state, setState] = useState<OnboardingState>(defaultOnboarding());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(onboarding.get());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) onboarding.set(state);
  }, [hydrated, state]);

  return { state, setState, hydrated };
}