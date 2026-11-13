let generation = 0;

export function nextAccountRuntimeGeneration(): number {
  generation += 1;
  return generation;
}

export function currentAccountRuntimeGeneration(): number {
  return generation;
}

export function isCurrentAccountRuntimeGeneration(value: number): boolean {
  return value === generation;
}
