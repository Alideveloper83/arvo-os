import assert from "node:assert/strict";
import { callbackDestination, callbackErrorMessage, safeCallbackDestination } from "./auth.callback";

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

console.log("AUTH-CALLBACK: redirect validation, recovery routing and error mapping pass");
