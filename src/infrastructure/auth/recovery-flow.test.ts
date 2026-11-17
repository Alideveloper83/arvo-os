import assert from "node:assert/strict";
import { consumeRecoveryFlow, isRecoveryFlowConsumed, readActiveRecoveryFlow, recoveryFlowId, setActiveRecoveryFlow } from "./recovery-flow.ts";

const stores = new Map<string, string>();
const storage = {
  getItem: (key: string) => stores.get(key) ?? null,
  setItem: (key: string, value: string) => { stores.set(key, value); },
  removeItem: (key: string) => { stores.delete(key); },
} as unknown as Storage;
(globalThis as unknown as { window: Window }).window = { localStorage: storage, sessionStorage: storage } as unknown as Window;

const first = await recoveryFlowId("recovery-credential-1");
const same = await recoveryFlowId("recovery-credential-1");
const second = await recoveryFlowId("recovery-credential-2");
assert.equal(first, same);
assert.notEqual(first, second);

setActiveRecoveryFlow(first);
assert.equal(readActiveRecoveryFlow(), first);
assert.equal(isRecoveryFlowConsumed(first), false);
consumeRecoveryFlow(first);
assert.equal(isRecoveryFlowConsumed(first), true);
assert.equal(readActiveRecoveryFlow(), null);
assert.equal(isRecoveryFlowConsumed(second), false);

console.log("RECOVERY-FLOW: token-free identity and single-use consumption pass");
