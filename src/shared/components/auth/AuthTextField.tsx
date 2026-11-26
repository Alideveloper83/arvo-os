import type { ComponentProps, ReactNode } from "react";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { AuthFieldError } from "./AuthFieldError";

export function AuthTextField({ label, labelAction, error, errorId, children, ...props }: ComponentProps<typeof Input> & {
  label: string;
  labelAction?: ReactNode;
  error?: string;
  errorId: string;
  children?: ReactNode;
}) {
  return <div className="space-y-1.5">
    <div className="flex items-center justify-between"><Label htmlFor={props.id} className="text-[13px] font-medium text-white">{label}</Label>{labelAction}</div>
    <Input {...props} className={`h-11 border-input bg-background/50 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring ${props.className ?? ""}`} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : props["aria-describedby"]} />
    <AuthFieldError id={errorId} message={error}>{children}</AuthFieldError>
  </div>;
}
