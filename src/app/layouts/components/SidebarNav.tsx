import { SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu } from "@/shared/ui/sidebar";
import { nav } from "../data/navigation";
import { SidebarNavItem } from "./SidebarNavItem";

export function SidebarNav({ pathname, collapsed }: { pathname: string; collapsed: boolean }) {
  return (
    <>
      {Array.from(new Set(nav.map((item) => item.section))).map((section) => (
        <SidebarGroup key={section}>
          {!collapsed && <SidebarGroupLabel className="px-2 text-[10px] uppercase tracking-wider text-muted-foreground/70">{section}</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.filter((item) => item.section === section).map((item) => {
                const active = !item.disabled && (pathname === item.url || pathname.startsWith(item.url + "/"));
                return <SidebarNavItem key={item.url} item={item} active={active} collapsed={collapsed} />;
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  );
}
