import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

export function AuthFieldError({
  id,
  message,
  children,
  className = "text-[#F87171]",
}: {
  id: string;
  message?: string;
  children?: ReactNode;
  className?: string;
}) {
  if (!message) return null;
  return (
    <p
      id={id}
      className={`flex items-center gap-1 text-[13px] ${className}`}
      role="alert"
      aria-live="polite"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {message}
      {children}
    </p>
  );
}
