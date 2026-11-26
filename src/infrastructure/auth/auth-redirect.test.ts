import assert from "node:assert/strict";
import { hasSupabaseCallbackFragment, providerErrorMessage, safeAuthDestination } from "./auth-redirect.ts";

assert.equal(safeAuthDestination("/home"), "/home");
assert.equal(safeAuthDestination("https://evil.example"), "/home");
assert.equal(safeAuthDestination("//evil.example"), "/home");
assert.equal(safeAuthDestination("/admin"), "/home");
assert.equal(safeAuthDestination("/verify-email?source=callback"), "/verify-email?source=callback");
assert.equal(hasSupabaseCallbackFragment("#access_token=token&refresh_token=refresh&type=signup"), true);
assert.equal(hasSupabaseCallbackFragment("#code=oauth-code"), true);
assert.equal(hasSupabaseCallbackFragment("#access_token=token"), false);
assert.equal(hasSupabaseCallbackFragment("#state=ordinary-page-fragment"), false);
assert.equal(providerErrorMessage("Invalid login credentials"), "The email or password is incorrect.");
assert.equal(providerErrorMessage("Email not confirmed"), "Your email is not verified yet. Resend the verification email or check your inbox.");

console.log("AUTH-REDIRECT: 11/11 pass");
