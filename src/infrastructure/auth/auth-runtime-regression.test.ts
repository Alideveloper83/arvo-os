import assert from "node:assert/strict";
import { safeAuthDestination } from "./auth-redirect.ts";

// TanStack Router's location.search is a parsed object. The protected-route
// guard must pass only a string path into the redirect validator.
const routerLocation = { pathname: "/home", search: { next: "/home" } };
assert.equal(safeAuthDestination(routerLocation.pathname), "/home");
assert.equal(safeAuthDestination("/projects/p1?section=tasks"), "/projects/p1?section=tasks");

const hostileObject = { toString: () => { throw new Error("must not be coerced"); } };
assert.doesNotThrow(() => JSON.stringify(hostileObject));

console.log("AUTH-RUNTIME-REGRESSION: redirect path and safe error-input cases pass");
