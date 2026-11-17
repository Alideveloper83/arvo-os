import assert from "node:assert/strict";
import { createUnavailableAuthService } from "./supabase-auth.ts";
import { isSupabaseConfigurationError } from "./supabase-config.ts";

const error = {
  code: "supabase_configuration_missing",
  message: "Supabase authentication is not configured for this deployment. An administrator must configure Supabase environment variables.",
};
const service = createUnavailableAuthService(error);
const states: string[] = [];
const unsubscribe = service.subscribe((state) => states.push(state.status));
assert.equal(states[0], "signed-out");
assert.equal(isSupabaseConfigurationError(error), true);

for (const result of [
  await service.getSession(),
  await service.signIn("person@example.com", "password"),
  await service.signUp("person@example.com", "password"),
  await service.requestPasswordReset("person@example.com"),
  await service.signOut(),
]) {
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.code, error.code);
    assert.match(result.error.message, /administrator/i);
    assert.equal(result.error.message.includes("test-secret"), false);
  }
}

unsubscribe();
console.log("SUPABASE-AUTH-CONFIGURATION: unavailable service and typed errors pass");
