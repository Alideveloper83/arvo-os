import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/shared/ui/button";

export function AuthSubmitButton({
  loading,
  loadingLabel,
  children,
  disabled,
  className = "",
  ...props
}: React.ComponentProps<typeof Button> & {
  loading?: boolean;
  loadingLabel: string;
  children: ReactNode;
}) {
  return (
    <Button
      {...props}
      type="submit"
      disabled={disabled || loading}
      className={`h-11 w-full rounded-[10px] font-medium shadow-glow transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring ${className}`}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" /> {loadingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
