import { type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { NotificationBell } from "@/components/NotificationBell";
import { LanguageSelector } from "@/components/LanguageSelector";
import { AccountMenu } from "@/components/AccountMenu";
import { useAppAuth } from "@/contexts/AuthContext";
import { useActivityTracker } from "@/hooks/useActivityTracker";
import { Brand } from "./Brand";
import { RoleSidebar } from "./RoleSidebar";
import { TeacherCourseList } from "./TeacherCourseList";
import { useAdminBadges } from "./useAdminBadges";
import { homePath, isItemActive, navigation, settingsPath, studentTabBar, type AppRole } from "./navigation";
import { cn } from "@/lib/utils";

/** Where the page sits in the navigation. Only shown when the group has a name. */
function Whereabouts({ role }: { role: AppRole }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const group = navigation[role].find((entry) => entry.items.some((item) => isItemActive(pathname, item)));
  const item = group?.items.find((entry) => isItemActive(pathname, entry));
  // Settings live in the account menu, so they have no sidebar group.
  const label = item ? t(item.key, item.label) : pathname === settingsPath[role] ? t("shell.nav.settings", "Settings") : null;
  if (!label) return null;
  return (
    <p className="hidden items-center gap-1.5 truncate text-sm md:flex">
      {group?.label && (
        <>
          <span className="text-muted-foreground">{t(`shell.group.${group.key}`, group.label)}</span>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" aria-hidden />
        </>
      )}
      <span className="font-medium text-forest">{label}</span>
    </p>
  );
}

/** The bar every signed-in page shares: menu, page context, language, notifications, account. */
export function AppTopBar({ role, children, className }: { role?: AppRole; children?: ReactNode; className?: string }) {
  const { profile } = useAppAuth();
  const { t } = useTranslation();
  const initials = (profile?.full_name || profile?.email || "U").trim().charAt(0).toUpperCase();
  return (
    <header className={cn("sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur-sm sm:px-5 lg:px-6", className)}>
      <SidebarTrigger className="h-9 w-9 text-slate-green hover:text-forest" aria-label={t("shell.toggleMenu", "Toggle menu")} />
      <div className="min-w-0 flex-1">
        {children || (role && (
          <>
            <Link to={homePath[role]} className="flex w-fit items-center rounded-md md:hidden" aria-label="DATA+ Academy">
              <Brand descriptor={false} className="[&_svg]:h-6" />
            </Link>
            <Whereabouts role={role} />
          </>
        ))}
      </div>
      <div className="flex items-center gap-0.5 sm:gap-1">
        <LanguageSelector />
        <NotificationBell />
        <AccountMenu profile={profile} fallback={initials} role={role} className="ml-2 h-9 w-9" />
      </div>
    </header>
  );
}

function StudentTabBar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <nav
      aria-label={t("shell.primaryNav", "Primary")}
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t bg-card md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {studentTabBar.map((item) => {
          const active = isItemActive(pathname, item);
          return (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-[3.75rem] flex-col items-center justify-center gap-1 text-[0.6875rem] transition-colors",
                  active ? "font-semibold text-forest" : "font-medium text-muted-foreground",
                )}
              >
                {active && <span aria-hidden className="absolute inset-x-6 top-0 h-[3px] rounded-b-sm bg-forest" />}
                <item.icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
                {t(item.key, item.label)}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The sidebar keeps the state the person last chose, across pages and visits. */
function sidebarWasOpen() {
  try {
    return !/(?:^|;\s*)sidebar:state=false/.test(document.cookie);
  } catch {
    return true;
  }
}

/**
 * Layout for every signed-in page: role sidebar, top bar, content column and,
 * for learners on phones, a bottom tab bar.
 */
export function AppShell({
  role,
  topBar,
  children,
  width = "default",
  sidebarExtra,
  badges,
  className,
}: {
  role: AppRole;
  /** Small context shown in the top bar in place of the breadcrumb. */
  topBar?: ReactNode;
  children: ReactNode;
  /** `flush` fills the viewport under the top bar (messages). */
  width?: "narrow" | "default" | "wide" | "full" | "flush";
  sidebarExtra?: ReactNode;
  badges?: React.ComponentProps<typeof RoleSidebar>["badges"];
  className?: string;
}) {
  const { pathname } = useLocation();
  const adminBadges = useAdminBadges(role === "admin");
  useActivityTracker();
  return (
    <SidebarProvider defaultOpen={sidebarWasOpen()}>
      <RoleSidebar role={role} badges={{ ...adminBadges, ...badges }}>
        {sidebarExtra ?? (role === "teacher" ? <TeacherCourseList /> : null)}
      </RoleSidebar>
      <SidebarInset className="min-w-0 bg-background">
        <AppTopBar role={role}>{topBar}</AppTopBar>
        <main
          key={pathname}
          className={cn(
            "animate-page-in mx-auto w-full min-w-0 flex-1",
            width === "flush"
              ? cn("flex h-[calc(100svh-4rem)] min-h-0 flex-col overflow-hidden", role === "student" && "max-md:h-[calc(100svh-7.75rem)]")
              : cn("px-4 py-7 sm:px-6 lg:px-10 lg:py-9", role === "student" && "pb-28 md:pb-10"),
            width === "narrow" && "max-w-4xl",
            width === "default" && "max-w-[76rem]",
            width === "wide" && "max-w-[92rem]",
            className,
          )}
        >
          {children}
        </main>
      </SidebarInset>
      {role === "student" && <StudentTabBar />}
    </SidebarProvider>
  );
}
