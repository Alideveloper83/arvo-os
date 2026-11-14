import assert from "node:assert/strict";
import { createSupabaseClient } from "./supabase-client.ts";
import { diagnoseSupabaseConfig, readSupabaseConfig, SupabaseConfigurationError } from "./supabase-config.ts";

assert.throws(
  () => readSupabaseConfig({}),
  (error: unknown) => error instanceof SupabaseConfigurationError
    && error.message.includes("VITE_SUPABASE_URL")
    && error.message.includes("VITE_SUPABASE_PUBLISHABLE_KEY"),
);

assert.throws(
  () => readSupabaseConfig({ VITE_SUPABASE_URL: "not-a-url", VITE_SUPABASE_PUBLISHABLE_KEY: "public-key" }),
  (error: unknown) => error instanceof SupabaseConfigurationError && error.message.includes("valid HTTP(S) URL"),
);

assert.deepEqual(
  readSupabaseConfig({ VITE_SUPABASE_URL: " https://example.supabase.co ", VITE_SUPABASE_PUBLISHABLE_KEY: " public-key " }),
  { url: "https://example.supabase.co", publishableKey: "public-key" },
);

const client = createSupabaseClient({ url: "https://example.supabase.co", publishableKey: "public-key" });
assert.ok(client.auth, "Supabase client initializes from validated public configuration");

assert.deepEqual(
  readSupabaseConfig({ NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "legacy-public-key" }),
  { url: "http://127.0.0.1:54321", publishableKey: "legacy-public-key" },
);

assert.deepEqual(
  diagnoseSupabaseConfig({ VITE_SUPABASE_URL: "https://example.supabase.co", VITE_SUPABASE_PUBLISHABLE_KEY: "public-key" }),
  { urlPresent: true, publishableKeyPresent: true, urlFormatValid: true },
);
assert.deepEqual(
  diagnoseSupabaseConfig({ VITE_SUPABASE_URL: "bad", VITE_SUPABASE_PUBLISHABLE_KEY: "" }),
  { urlPresent: true, publishableKeyPresent: false, urlFormatValid: false },
);

console.log("SUPABASE-CONFIG: 6/6 pass");
