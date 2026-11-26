import { Eye, EyeOff } from "lucide-react";
import type { ComponentProps } from "react";
import { Input } from "@/shared/ui/input";

type InputProps = ComponentProps<typeof Input>;

export function PasswordInput({
  visible,
  onVisibilityChange,
  className,
  ...props
}: InputProps & { visible: boolean; onVisibilityChange: () => void }) {
  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className={`pr-10 ${className ?? ""}`}
      />
      <button
        type="button"
        onClick={onVisibilityChange}
        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
