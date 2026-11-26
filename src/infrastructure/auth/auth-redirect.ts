const DEFAULT_DESTINATION = "/home";
const ALLOWED_DESTINATIONS = new Set(["/home", "/login", "/signup", "/verify-email", "/onboarding/welcome"]);
const ALLOWED_PREFIXES = ["/workspace", "/projects", "/tasks", "/knowledge", "/memory", "/agents", "/inbox", "/forge", "/builder", "/notifications", "/settings", "/profile", "/connections", "/deployments"];

/** Only same-origin, known application paths may be used after auth callbacks. */
export function safeAuthDestination(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return DEFAULT_DESTINATION;
  const path = value.split("?")[0].split("#")[0];
  return ALLOWED_DESTINATIONS.has(path) || ALLOWED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
    ? value
    : DEFAULT_DESTINATION;
}

export function authCallbackUrl(next: string = DEFAULT_DESTINATION, flow?: "signup"): string {
  const destination = safeAuthDestination(next);
  const path = `/auth/callback?next=${encodeURIComponent(destination)}${flow ? `&flow=${flow}` : ""}`;
  return typeof window === "undefined" ? path : `${window.location.origin}${path}`;
}

export function hasSupabaseCallbackFragment(hash: string): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return ["access_token", "refresh_token", "code", "error", "error_code", "error_description"].some((key) => params.has(key))
    && (params.has("type") || params.has("code") || params.has("error"));
}

export function providerErrorMessage(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("email not confirmed") || normalized.includes("email_not_confirmed")) {
    return "Your email is not verified yet. Resend the verification email or check your inbox.";
  }
  if (normalized.includes("invalid login credentials")) return "The email or password is incorrect.";
  if (normalized.includes("user already registered")) return "An account with that email already exists. Try signing in.";
  if (normalized.includes("rate limit")) return "Too many attempts. Please wait a moment and try again.";
  return message || "Authentication could not be completed. Please try again.";
}
