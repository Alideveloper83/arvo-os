import { safeAuthDestination } from "@/infrastructure/auth/auth-redirect";
import { ensureAccountProfile, readAccountProfile } from "./account-profile";

/**
 * Resolve the first safe destination after authentication. A profile that has
 * not completed onboarding always wins over the requested application route.
 * Profile read/create failures fail closed to onboarding rather than exposing
 * the protected application as if setup had completed.
 */
export async function postAuthDestination(
  next: string | null | undefined,
  fullName?: string | null,
): Promise<string> {
  const destination = safeAuthDestination(next ?? "/home");
  const profile = await readAccountProfile();
  if (!profile.ok) return "/onboarding/welcome";
  if (!profile.value) {
    const created = await ensureAccountProfile({ fullName: fullName?.trim() || null });
    if (!created.ok || created.value.onboardingStatus === "incomplete")
      return "/onboarding/welcome";
  } else if (profile.value.onboardingStatus === "incomplete") {
    return "/onboarding/welcome";
  }
  return destination === "/onboarding/welcome" ? "/home" : destination;
}
