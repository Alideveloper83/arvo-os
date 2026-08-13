import { SidebarGroup, SidebarGroupContent, SidebarMenu } from "@/shared/ui/sidebar";
import { nav } from "../data/navigation";
import { SidebarNavItem } from "./SidebarNavItem";

export function SidebarNav({ pathname, collapsed }: { pathname: string; collapsed: boolean }) {
  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {nav.map((item) => {
            const active = !item.disabled && (pathname === item.url || pathname.startsWith(item.url + "/"));
            return <SidebarNavItem key={item.url} item={item} active={active} collapsed={collapsed} />;
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
