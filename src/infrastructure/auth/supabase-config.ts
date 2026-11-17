export type PublicAuthEnv = Record<string, unknown>;

export class SupabaseConfigurationError extends Error {
  readonly code = "supabase_configuration_missing";

  constructor(message: string) {
    super(message);
    this.name = "SupabaseConfigurationError";
  }
}

export function isSupabaseConfigurationError(error: { code?: string } | unknown): boolean {
  return error instanceof SupabaseConfigurationError || (
    typeof error === "object" && error !== null && "code" in error
    && error.code === "supabase_configuration_missing"
  );
}

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

export interface SupabaseConfigDiagnostics {
  urlPresent: boolean;
  publishableKeyPresent: boolean;
  urlFormatValid: boolean;
}

function readValue(source: PublicAuthEnv, primary: string, legacy: string): string {
  const value = source[primary] ?? source[legacy];
  return typeof value === "string" ? value.trim() : "";
}

function isSupabaseUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function diagnoseSupabaseConfig(env?: PublicAuthEnv): SupabaseConfigDiagnostics {
  const source = env ?? ((import.meta as ImportMeta & { env?: PublicAuthEnv }).env ?? {});
  const url = readValue(source, "VITE_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  const publishableKey = readValue(source, "VITE_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  return {
    urlPresent: Boolean(url),
    publishableKeyPresent: Boolean(publishableKey),
    urlFormatValid: isSupabaseUrl(url),
  };
}

/** Reads only browser-safe Supabase configuration. No service key is accepted. */
export function readSupabaseConfig(env?: PublicAuthEnv): SupabasePublicConfig {
  const source = env ?? ((import.meta as ImportMeta & { env?: PublicAuthEnv }).env ?? {});
  const url = readValue(source, "VITE_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  const publishableKey = readValue(source, "VITE_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");

  const missing = [
    !url && "VITE_SUPABASE_URL",
    !publishableKey && "VITE_SUPABASE_PUBLISHABLE_KEY",
  ].filter(Boolean) as string[];
  if (missing.length) {
    throw new SupabaseConfigurationError(
      `Supabase authentication is not configured for this deployment. An administrator must configure ${missing.join(" and ")}.`,
    );
  }
  if (!isSupabaseUrl(url)) {
    throw new SupabaseConfigurationError("Supabase authentication is not configured for this deployment: the Supabase URL is not a valid HTTP(S) URL.");
  }
  return { url, publishableKey };
}
