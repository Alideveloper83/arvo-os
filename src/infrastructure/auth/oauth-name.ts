import type { SignupMethod } from "./signup-intent";

type ProviderMetadata = Record<string, unknown> | null | undefined;

function usable(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized || null;
}

export function resolveOAuthDisplayName(method: SignupMethod, metadata: ProviderMetadata): string | null {
  const source = metadata ?? {};
  const preferred = method === "email" ? [source.display_name, source.full_name, source.name] : [source.full_name, source.name];
  if (method === "github") preferred.push(source.user_name, source.preferred_username);
  for (const value of preferred) {
    const name = usable(value);
    if (name) return name;
  }
  return null;
}
