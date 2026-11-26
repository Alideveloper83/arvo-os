export const COMMON_WEAK_PASSWORDS = new Set(["password", "password1", "12345678", "qwerty", "qwerty123", "letmein", "welcome", "admin", "iloveyou"]);
export const STRENGTH_LABELS = ["Too weak", "Weak", "Fair", "Good", "Strong", "Excellent"] as const;

export interface PasswordStrength { score: number; label: typeof STRENGTH_LABELS[number]; unmet: string[] }

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: "Too weak", unmet: ["Use at least 8 characters."] };
  const lower = password.toLowerCase();
  const unmet: string[] = [];
  if (password.length < 8) unmet.push("Use at least 8 characters.");
  if (!/[a-z]/.test(password)) unmet.push("Add a lowercase letter.");
  if (!/[A-Z]/.test(password)) unmet.push("Add an uppercase letter.");
  if (!/[0-9]/.test(password)) unmet.push("Add a number.");
  if (!/[^A-Za-z0-9]/.test(password)) unmet.push("Add a symbol.");
  const variety = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((pattern) => pattern.test(password)).length;
  let score = (password.length >= 8 ? 1 : 0) + (password.length >= 12 ? 1 : 0) + variety;
  if (COMMON_WEAK_PASSWORDS.has(lower) || /^(.)\1+$/.test(password) || /^(012345|123456|654321|qwerty)/i.test(password)) score = 0;
  score = Math.min(5, score);
  return { score, label: STRENGTH_LABELS[score], unmet };
}

export function passwordStrength(password: string): number { return evaluatePasswordStrength(password).score; }
