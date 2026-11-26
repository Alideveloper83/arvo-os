import assert from "node:assert/strict";
import { callbackDestination, callbackErrorMessage, isSignupVerificationCallback, safeCallbackDestination, shouldInitializeSignupProfile, signupProfileInputFromIntent } from "./auth.callback";
import { createSignupIntent, type SignupIntent } from "@/infrastructure/auth/signup-intent";

assert.equal(safeCallbackDestination("/projects?tab=active#runs"), "/projects?tab=active#runs");
assert.equal(safeCallbackDestination("//evil.example"), "/home");
assert.equal(safeCallbackDestination("https://evil.example"), "/home");
assert.equal(safeCallbackDestination("javascript:alert(1)"), "/home");
assert.equal(safeCallbackDestination("/\\evil.example"), "/home");
assert.equal(safeCallbackDestination(undefined), "/home");

const recovery = callbackDestination(new URLSearchParams("type=recovery&next=/projects"));
assert.equal(recovery.destination, "/reset-password");
assert.equal(recovery.retryNext, "/projects");
assert.equal(recovery.recovery, true);

assert.equal(callbackErrorMessage(new URLSearchParams("error=otp_expired")), "This link has expired or was already used.");
assert.equal(callbackErrorMessage(new URLSearchParams("error=access_denied")), "Sign-in was cancelled. You can try again.");
assert.equal(callbackErrorMessage(new URLSearchParams("error=email_not_confirmed")), "We couldn't verify your email with that provider.");
assert.equal(callbackErrorMessage(new URLSearchParams("error=unknown")), "Something went wrong while signing you in.");
assert.equal(callbackErrorMessage(new URLSearchParams()), null);
assert.equal(isSignupVerificationCallback(new URLSearchParams("type=signup")), true);
assert.equal(isSignupVerificationCallback(new URLSearchParams("type=recovery")), false);

const signupIntent = createSignupIntent({ method: "google", fullName: "  Google Person  ", termsVersion: "2026-01", privacyVersion: "2026-01" }, Date.now());
assert.equal(signupIntent.ok, true, "valid Google signup intent is accepted");
if (signupIntent.ok) {
  assert.equal(signupProfileInputFromIntent(signupIntent.value)?.fullName, "Google Person", "callback uses normalized signup name");
  assert.equal(signupProfileInputFromIntent({ ...signupIntent.value, fullName: " " } as SignupIntent), null, "callback refuses an invalid signup name");
}
assert.equal(shouldInitializeSignupProfile(false, false, null), false, "existing-user OAuth without signup intent skips profile initialization");
assert.equal(shouldInitializeSignupProfile(false, true, "signup"), true, "OAuth signup intent initializes a profile");
assert.equal(shouldInitializeSignupProfile(true, true, "signup"), false, "recovery never initializes a signup profile");

console.log("AUTH-CALLBACK: redirect validation, recovery routing and error mapping pass");
