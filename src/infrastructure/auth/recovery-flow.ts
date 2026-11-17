const ACTIVE_FLOW_KEY = "arvo:password-recovery-active:v1";
const CONSUMED_FLOW_KEY = "arvo:password-recovery-consumed:v1";
const MAX_CONSUMED_FLOWS = 32;

function storageGet(storage: Storage, key: string): string | null {
  try { return storage.getItem(key); } catch { return null; }
}

function storageSet(storage: Storage, key: string, value: string): void {
  try { storage.setItem(key, value); } catch { /* storage is a hint, never authorization */ }
}

function storageRemove(storage: Storage, key: string): void {
  try { storage.removeItem(key); } catch { /* storage is a hint, never authorization */ }
}

export function recoveryCredential(params: URLSearchParams): string | null {
  return params.get("code") || params.get("access_token") || null;
}

export async function recoveryFlowId(credential: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
    const bytes = new TextEncoder().encode(credential);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  let hash = 2166136261;
  for (let index = 0; index < credential.length; index += 1) hash = Math.imul(hash ^ credential.charCodeAt(index), 16777619);
  return `fallback-${(hash >>> 0).toString(16)}`;
}

export function setActiveRecoveryFlow(flowId: string): void {
  if (typeof window === "undefined") return;
  storageSet(window.sessionStorage, ACTIVE_FLOW_KEY, flowId);
}

export function readActiveRecoveryFlow(): string | null {
  if (typeof window === "undefined") return null;
  return storageGet(window.sessionStorage, ACTIVE_FLOW_KEY);
}

export function clearActiveRecoveryFlow(): void {
  if (typeof window === "undefined") return;
  storageRemove(window.sessionStorage, ACTIVE_FLOW_KEY);
}

export function isRecoveryFlowConsumed(flowId: string): boolean {
  if (typeof window === "undefined") return false;
  const raw = storageGet(window.localStorage, CONSUMED_FLOW_KEY);
  if (!raw) return false;
  try {
    const values = JSON.parse(raw) as unknown;
    return Array.isArray(values) && values.includes(flowId);
  } catch {
    return false;
  }
}

export function consumeRecoveryFlow(flowId: string): void {
  if (typeof window === "undefined") return;
  const raw = storageGet(window.localStorage, CONSUMED_FLOW_KEY);
  let values: string[] = [];
  try {
    const parsed = raw ? JSON.parse(raw) as unknown : [];
    if (Array.isArray(parsed)) values = parsed.filter((value): value is string => typeof value === "string");
  } catch { /* replace malformed marker with a safe clean list */ }
  if (!values.includes(flowId)) values.push(flowId);
  storageSet(window.localStorage, CONSUMED_FLOW_KEY, JSON.stringify(values.slice(-MAX_CONSUMED_FLOWS)));
  clearActiveRecoveryFlow();
}
