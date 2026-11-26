import type { ChangeEventHandler, FocusEventHandler, ReactNode } from "react";
import { Label } from "@/shared/ui/label";
import { AuthFieldError } from "./AuthFieldError";
import { PasswordInput } from "./PasswordInput";

export function AuthPasswordField({
  id,
  label = "Password",
  labelAction,
  value,
  visible,
  onVisibilityChange,
  onChange,
  onBlur,
  error,
  errorId,
  describedBy,
  autoComplete = "current-password",
  placeholder,
  children,
}: {
  id: string;
  label?: string;
  labelAction?: ReactNode;
  value: string;
  visible: boolean;
  onVisibilityChange: () => void;
  onChange: ChangeEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  error?: string;
  errorId: string;
  describedBy?: string;
  autoComplete?: string;
  placeholder?: string;
  children?: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Label htmlFor={id} className="text-[13px] font-medium text-white">
          {label}
        </Label>
        {labelAction}
      </div>
      <PasswordInput
        id={id}
        value={value}
        visible={visible}
        onVisibilityChange={onVisibilityChange}
        onChange={onChange}
        onBlur={onBlur}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={[error && errorId, describedBy].filter(Boolean).join(" ") || undefined}
        className="h-11 border-input bg-background/50 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring"
      />
      {children}
      <AuthFieldError id={errorId} message={error} />
    </div>
  );
}
