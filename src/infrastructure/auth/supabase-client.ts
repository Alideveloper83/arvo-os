import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readSupabaseConfig, type SupabasePublicConfig } from "./supabase-config.ts";

export type ArvoSupabaseClient = SupabaseClient;

let client: ArvoSupabaseClient | null = null;

export function createSupabaseClient(config: SupabasePublicConfig): ArvoSupabaseClient {
  return createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: "arvo.supabase.auth",
    },
  });
}

/** One browser client with persisted sessions and automatic token refresh. */
export function getSupabaseClient(): ArvoSupabaseClient {
  if (client) return client;
  const config = readSupabaseConfig();
  client = createSupabaseClient(config);
  return client;
}

export function isSupabaseClientInitialized(): boolean {
  return client !== null;
}

/** Test-only replacement point; production code never calls this. */
export function setSupabaseClientForTests(next: ArvoSupabaseClient | null): void {
  client = next;
}
