import assert from "node:assert/strict";
import { combineRegistrySubscriptions } from "./registry-subscription.ts";

const dataListeners = new Set<() => void>();
const statusListeners = new Set<() => void>();
let notifications = 0;

const unsubscribe = combineRegistrySubscriptions(
  (listener) => { dataListeners.add(listener); return () => dataListeners.delete(listener); },
  (listener) => { statusListeners.add(listener); return () => statusListeners.delete(listener); },
  () => { notifications += 1; },
);

assert.equal(dataListeners.size, 1);
assert.equal(statusListeners.size, 1);
dataListeners.forEach((listener) => listener());
statusListeners.forEach((listener) => listener());
assert.equal(notifications, 2, "data adoption and ready transitions both notify consumers");

unsubscribe();
assert.equal(dataListeners.size, 0);
assert.equal(statusListeners.size, 0);

console.log("REGISTRY-SUBSCRIPTION: data and readiness notifications pass");
