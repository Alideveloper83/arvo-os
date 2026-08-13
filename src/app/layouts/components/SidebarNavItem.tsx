import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { SidebarMenuButton, SidebarMenuItem } from "@/shared/ui/sidebar";
import type { nav } from "../data/navigation";

type NavItem = (typeof nav)[number];

export function SidebarNavItem({ item, active, collapsed }: { item: NavItem; active: boolean; collapsed: boolean }) {
  if (item.disabled) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip={`${item.title} — coming soon`}
          className="gap-2.5 cursor-default text-foreground/70 hover:text-foreground"
          onClick={() => toast("Builder is coming soon ✨")}
        >
          <item.icon className="h-4 w-4" />
          <span>{item.title}</span>
          {item.badge && !collapsed && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-md border border-primary/30 bg-gradient-to-r from-primary/20 via-primary/10 to-transparent px-1.5 py-0.5 text-[9px] font-semibold text-primary tracking-wider uppercase shadow-[0_0_0_1px_theme(colors.primary/0.1)]">
              <span className="h-1 w-1 rounded-full bg-primary animate-pulse" />
              {item.badge}
            </span>
          )}
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
        <Link to={item.url} className="gap-2.5">
          <item.icon className="h-4 w-4" />
          <span>{item.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
