import assert from "node:assert/strict";
import { providerErrorMessage, safeAuthDestination } from "./auth-redirect.ts";

assert.equal(safeAuthDestination("/home"), "/home");
assert.equal(safeAuthDestination("https://evil.example"), "/home");
assert.equal(safeAuthDestination("//evil.example"), "/home");
assert.equal(safeAuthDestination("/admin"), "/home");
assert.equal(safeAuthDestination("/verify-email?source=callback"), "/verify-email?source=callback");
assert.equal(providerErrorMessage("Invalid login credentials"), "The email or password is incorrect.");
assert.equal(providerErrorMessage("Email not confirmed"), "Your email is not verified yet. Resend the verification email or check your inbox.");

console.log("AUTH-REDIRECT: 7/7 pass");
