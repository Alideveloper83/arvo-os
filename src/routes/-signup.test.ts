import assert from "node:assert/strict";
import { deriveDisplayName, evaluatePasswordStrength, passwordStrength, signupVerificationDestination, signupVerificationSearch, validateSignupForm, type SignupFormValues } from "./signup";

const valid: SignupFormValues = {
  name: "Alice Example",
  email: "alice@example.com",
  password: "Password1!",
  confirm: "Password1!",
};

assert.equal(Object.keys(validateSignupForm(valid, true)).length, 0, "valid manual signup passes");
assert.ok(validateSignupForm({ ...valid, email: "bad" }, true).email);
assert.equal(Object.keys(validateSignupForm({ ...valid, confirm: "different" }, true)).length, 0, "confirm password is no longer part of signup validation");
assert.ok(validateSignupForm(valid, false).legal);
assert.equal(passwordStrength("Password1!"), 5);
assert.equal(evaluatePasswordStrength("password").label, "Too weak");
assert.ok(evaluatePasswordStrength("abc").unmet.includes("Use at least 8 characters."));
assert.ok(evaluatePasswordStrength("Password1!").score > evaluatePasswordStrength("password").score);
assert.deepEqual(signupVerificationSearch(" alice@example.com ", "/projects/one"), { email: "alice@example.com", next: "/projects/one" });
assert.deepEqual(signupVerificationSearch("alice@example.com", "https://unsafe.example"), { email: "alice@example.com", next: "/home" });
assert.equal(signupVerificationDestination("alice@example.com", "/projects/one"), "/verify-email?email=alice%40example.com&next=%2Fprojects%2Fone");
assert.equal(deriveDisplayName("alice.example+arvo@example.com"), "Alice Example Arvo");

console.log("SIGNUP-VALIDATION: required fields, password strength and legal configuration pass");
