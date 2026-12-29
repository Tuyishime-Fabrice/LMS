import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar,
} from "@/components/ui/sidebar";
import { Brand } from "./Brand";
import { homePath, isItemActive, navigation, type AppRole, type NavItem } from "./navigation";
import { cn } from "@/lib/utils";

type Badges = Partial<Record<NonNullable<NavItem["badge"]>, number>>;

/**
 * One sidebar for every role. Groups and items come from `navigation.ts`,
 * so the three roles look and behave the same.
 */
export function RoleSidebar({
  role,
  badges = {},
  children,
}: {
  role: AppRole;
  badges?: Badges;
  /** Optional extra section (for example a teacher's course list). */
  children?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  return (
    <Sidebar collapsible="icon" className="on-forest !border-r-0">
      <SidebarHeader className={cn("h-16 justify-center", collapsed ? "items-center px-0" : "px-6")}>
        <NavLink to={homePath[role]} aria-label="DATA+ Academy" className="rounded-md">
          <Brand compact={collapsed} tone="reversed" />
        </NavLink>
      </SidebarHeader>

      <SidebarContent className={cn("scrollbar-hide gap-0 pb-6 pt-2", collapsed && "items-center")}>
        {navigation[role].map((group, index) => (
          <SidebarGroup key={group.key} className={cn("px-3 py-2", collapsed && "w-auto px-0 py-1")}>
            {group.label && !collapsed && (
              <SidebarGroupLabel className="h-8 px-3 text-xs font-medium text-sage/70">
                {t(`shell.group.${group.key}`, group.label)}
              </SidebarGroupLabel>
            )}
            {collapsed && index > 0 && <span aria-hidden className="mx-auto mb-2 h-px w-6 bg-sidebar-border" />}
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => {
                  const active = isItemActive(pathname, item);
                  const label = t(item.key, item.label);
                  const count = item.badge ? badges[item.badge] || 0 : 0;
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={label}
                        className={cn(
                          "relative h-10 gap-3 rounded-lg px-3 text-[0.875rem] font-medium text-sidebar-foreground transition-colors duration-150",
                          "hover:bg-white/[0.06] hover:text-white active:bg-white/10 active:text-white",
                          "data-[active=true]:bg-sidebar-accent data-[active=true]:font-semibold data-[active=true]:text-white",
                        )}
                      >
                        <NavLink to={item.to} onClick={() => isMobile && setOpenMobile(false)} aria-current={active ? "page" : undefined}>
                          <item.icon className={cn("!size-[1.125rem]", active ? "text-lime" : "text-sage/80")} strokeWidth={active ? 2.2 : 1.8} />
                          {!collapsed && <span>{label}</span>}
                        </NavLink>
                      </SidebarMenuButton>
                      {count > 0 && !collapsed && (
                        <SidebarMenuBadge className="!top-2.5 right-2.5 h-5 min-w-5 rounded-md bg-lime px-1.5 text-[0.6875rem] font-semibold !text-forest">
                          {count}
                        </SidebarMenuBadge>
                      )}
                      {count > 0 && collapsed && <span aria-hidden className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-lime ring-2 ring-forest" />}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
        {!collapsed && children}
      </SidebarContent>

      <SidebarRail className="hover:after:bg-eucalyptus" />
    </Sidebar>
  );
}
