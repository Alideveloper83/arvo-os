import { Sun, Moon } from "lucide-react";
import { SidebarTrigger } from "@/shared/ui/sidebar";
import { Button } from "@/shared/ui/button";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { useTheme } from "@/shared/components/theme-provider";
import { BrandBadge } from "./BrandBadge";
import { GlobalSearch } from "./GlobalSearch";
import { NotificationsDrawer } from "./NotificationsDrawer";

export function TopBar() {
  const { theme, toggle } = useTheme();
  return (
    <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-border bg-background/80 px-3 backdrop-blur-md">
      <SidebarTrigger className="-ml-1" />
      <BrandBadge />
      <div className="hidden sm:flex flex-1 max-w-md items-center">
        <GlobalSearch />
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggle} aria-label="Toggle theme">
          {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </Button>
        <NotificationsDrawer />
        <Avatar className="h-7 w-7 ml-1">
          <AvatarFallback className="text-[10px] bg-primary/20 text-primary">AK</AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
