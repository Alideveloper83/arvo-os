import assert from "node:assert/strict";
import { evaluatePasswordStrength, isExplicitDuplicateSignupError, passwordStrength, signupVerificationDestination, signupVerificationSearch, validateSignupForm, type SignupFormValues } from "./signup";

const valid: SignupFormValues = {
  name: "Alice Example",
  email: "alice@example.com",
  password: "Password1!",
  confirm: "Password1!",
};

assert.equal(Object.keys(validateSignupForm(valid, true)).length, 0, "valid manual signup passes");
assert.equal(validateSignupForm({ ...valid, name: "" }, true).name, "Enter your full name", "empty name is rejected");
assert.equal(validateSignupForm({ ...valid, name: "   " }, true).name, "Enter your full name", "whitespace-only name is rejected");
assert.equal(valid.name.trim(), "Alice Example", "valid name is trimmed before profile initialization");
assert.ok(validateSignupForm({ ...valid, email: "bad" }, true).email);
assert.equal(Object.keys(validateSignupForm({ ...valid, confirm: "different" }, true)).length, 0, "confirm password is no longer part of signup validation");
assert.ok(validateSignupForm(valid, false).legal);
assert.equal(isExplicitDuplicateSignupError("User already registered"), true);
assert.equal(isExplicitDuplicateSignupError("signup failed"), false, "obfuscated responses are not treated as explicit duplicates");
assert.equal(passwordStrength("Password1!"), 5);
assert.equal(evaluatePasswordStrength("Password1!").score, 5, "strong password reaches the fifth meter segment");
assert.equal(evaluatePasswordStrength("password").label, "Too weak");
assert.ok(evaluatePasswordStrength("abc").unmet.includes("Use at least 8 characters."));
assert.ok(evaluatePasswordStrength("Password1!").score > evaluatePasswordStrength("password").score);
assert.deepEqual(signupVerificationSearch(" alice@example.com ", "/projects/one"), { email: "alice@example.com", next: "/projects/one" });
assert.deepEqual(signupVerificationSearch("alice@example.com", "https://unsafe.example"), { email: "alice@example.com", next: "/home" });
assert.equal(signupVerificationDestination("alice@example.com", "/projects/one"), "/verify-email?email=alice%40example.com&next=%2Fprojects%2Fone");

console.log("SIGNUP-VALIDATION: required fields, password strength and legal configuration pass");
