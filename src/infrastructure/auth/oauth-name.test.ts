import assert from "node:assert/strict";
import { resolveOAuthDisplayName } from "./oauth-name";

assert.equal(resolveOAuthDisplayName("google", { full_name: "  Google Person  ", name: "Fallback" }), "Google Person");
assert.equal(resolveOAuthDisplayName("google", { name: "Google Name" }), "Google Name");
assert.equal(resolveOAuthDisplayName("github", { full_name: "GitHub Person" }), "GitHub Person");
assert.equal(resolveOAuthDisplayName("github", { name: "GitHub Name" }), "GitHub Name");
assert.equal(resolveOAuthDisplayName("github", { user_name: "octocat" }), "octocat");
assert.equal(resolveOAuthDisplayName("github", { preferred_username: "octocat" }), "octocat");
assert.equal(resolveOAuthDisplayName("google", { full_name: "  ", name: "" }), null);
assert.equal(resolveOAuthDisplayName("github", { email: "person@example.com" }), null, "email is never used as a name");

console.log("OAUTH-NAME: provider metadata precedence and safe fallback pass");
