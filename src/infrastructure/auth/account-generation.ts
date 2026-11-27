let generation = 0;
const listeners = new Set<(generation: number) => void>();

export function nextAccountRuntimeGeneration(): number {
  generation += 1;
  listeners.forEach((listener) => listener(generation));
  return generation;
}

export function currentAccountRuntimeGeneration(): number {
  return generation;
}

export function isCurrentAccountRuntimeGeneration(value: number): boolean {
  return value === generation;
}

/** Subscribe to account-scope changes so in-memory auth/profile caches can be cleared. */
export function subscribeAccountRuntimeGeneration(listener: (generation: number) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
