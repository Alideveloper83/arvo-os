import { Link } from "@tanstack/react-router";
import { SidebarMenuButton, SidebarMenuItem } from "@/shared/ui/sidebar";
import type { nav } from "../data/navigation";

type NavItem = (typeof nav)[number];

export function SidebarNavItem({ item, active }: { item: NavItem; active: boolean; collapsed: boolean }) {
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
