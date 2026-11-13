import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { User, Settings as SettingsIcon, LogOut } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator,
} from "@/shared/ui/dropdown-menu";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { providerErrorMessage } from "@/infrastructure/auth/auth-redirect";
import { useIdentity } from "@/shared/hooks/use-identity";
import { useState } from "react";

export function ProfileMenu({ collapsed }: { collapsed: boolean }) {
  const navigate = useNavigate();
  const { name, avatar, initials, email } = useIdentity();
  const [loggingOut, setLoggingOut] = useState(false);
  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const result = await getSupabaseAuth().signOut();
      if (!result.ok) { toast.error(providerErrorMessage(result.error.message)); return; }
      toast.success("Logged out");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Logout could not be completed.");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex w-full items-center gap-2.5 rounded-md p-1 hover:bg-sidebar-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
          <Avatar className="h-7 w-7">
            {avatar && <AvatarImage src={avatar} alt={name} />}
            <AvatarFallback className="text-[10px] bg-primary/20 text-primary">{initials}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-xs font-medium">{name}</p>
              <p className="truncate text-[10px] text-muted-foreground">{email}</p>
            </div>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuLabel className="text-xs">{name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate({ to: "/profile" })}>
          <User className="mr-2 h-4 w-4" /> Profile
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate({ to: "/settings" })}>
          <SettingsIcon className="mr-2 h-4 w-4" /> Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          disabled={loggingOut}
          onClick={() => void logout()}
        >
          <LogOut className="mr-2 h-4 w-4" /> {loggingOut ? "Logging out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
