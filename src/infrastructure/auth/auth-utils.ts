/** Simulates network latency for the mock auth flows. */
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
