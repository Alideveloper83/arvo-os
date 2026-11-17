import assert from "node:assert/strict";
import { evaluatePasswordStrength } from "./signup";
import { validateResetPassword } from "./reset-password";

assert.equal(validateResetPassword("", ""), "Enter a new password.");
assert.equal(validateResetPassword("short", "short"), "Use at least 8 characters.");
assert.equal(validateResetPassword("aaaaaaaa", "aaaaaaaa"), "Choose a stronger password.");
assert.equal(validateResetPassword("StrongPass1!", "DifferentPass1!"), "Passwords do not match.");
assert.equal(validateResetPassword("StrongPass1!", "StrongPass1!"), null);
assert.ok(evaluatePasswordStrength("StrongPass1!").score >= 3);

console.log("RESET-PASSWORD: validation and password-strength cases pass");
