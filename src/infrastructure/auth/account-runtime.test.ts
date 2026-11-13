import assert from "node:assert/strict";
import { currentAccountRuntimeGeneration, isCurrentAccountRuntimeGeneration, nextAccountRuntimeGeneration } from "./account-generation.ts";

const before = currentAccountRuntimeGeneration();
const next = nextAccountRuntimeGeneration();
assert.equal(next, before + 1);
assert.equal(currentAccountRuntimeGeneration(), next);
assert.equal(isCurrentAccountRuntimeGeneration(next), true);
assert.equal(isCurrentAccountRuntimeGeneration(before), false);

console.log("ACCOUNT-RUNTIME: generation reset and stale-generation rejection pass");
