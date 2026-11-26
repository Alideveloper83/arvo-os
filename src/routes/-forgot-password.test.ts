import assert from "node:assert/strict";
import { forgotPasswordSuccessMessage, friendlyError } from "./forgot-password";

assert.match(forgotPasswordSuccessMessage, /If an account exists/i);
assert.match(forgotPasswordSuccessMessage, /spam folder/i);
assert.match(friendlyError("rate limit exceeded", 429), /wait/i);
assert.match(friendlyError("reset failed", 400), /couldn't send/i);
assert.doesNotMatch(friendlyError("user not found", 400), /not found|does not exist/i);

console.log("FORGOT-PASSWORD: generic success and non-enumerating errors pass");
