import type { PasswordStrength } from "./password-strength";

export function PasswordStrengthIndicator({ password, strength }: { password: string; strength: PasswordStrength }) {
  const level = password ? Math.min(5, Math.max(1, strength.score)) : 0;
  const label = ["", "Weak", "Fair", "Good", "Strong", "Excellent"][level];
  const color = level === 1 ? "bg-destructive" : level === 2 ? "bg-[#F5B14C]" : level === 3 ? "bg-primary" : "bg-[#5CE1C6]";
  const textColor = level === 1 ? "text-destructive" : level === 2 ? "text-[#F5B14C]" : level === 3 ? "text-primary" : "text-[#5CE1C6]";
  return <div id="password-strength" aria-live="polite" className="space-y-1">
    <div className="flex gap-1.5" role="meter" aria-label={password ? `Password strength: ${label}` : "Password strength: empty"} aria-valuemin={0} aria-valuemax={5} aria-valuenow={level}>
      {[0, 1, 2, 3, 4].map((segment) => <span key={segment} className={`h-1 flex-1 rounded-sm ${segment < level ? color : "bg-muted/60"}`} />)}
    </div>
    <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{password ? strength.unmet.slice(0, 1).join(" ") || "Password meets the basic requirements." : "At least 8 characters"}</span>{password && <span className={`font-medium ${textColor}`}>{label}</span>}</div>
  </div>;
}
