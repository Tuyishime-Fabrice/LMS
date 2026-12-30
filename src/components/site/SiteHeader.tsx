import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LanguageSelector } from "@/components/LanguageSelector";
import { Brand } from "@/components/shell/Brand";
import { homePath, type AppRole } from "@/components/shell/navigation";
import { useAppAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const links = [
  { to: "/courses", key: "site.nav.courses", label: "Courses" },
  { to: "/#how-it-works", key: "site.nav.how", label: "How it works" },
  { to: "/exhibition", key: "site.nav.exhibition", label: "Exhibition" },
  { to: "/about", key: "site.nav.about", label: "About" },
  { to: "/contact", key: "site.nav.contact", label: "Contact" },
];

/** Where a signed-in visitor goes when they leave the public site. */
function useDashboardPath() {
  const { user, profile } = useAppAuth();
  const role = profile?.role as AppRole | undefined;
  return user && role && role in homePath ? homePath[role] : null;
}

/**
 * Header for every public page. Over a forest hero it starts transparent and
 * turns solid once the page scrolls.
 */
export function SiteHeader({ overForest = false }: { overForest?: boolean }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const dashboard = useDashboardPath();
  const onForest = overForest;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-200",
        onForest ? "on-forest text-white" : "bg-background/95 backdrop-blur-sm",
        onForest && (scrolled ? "border-white/10 bg-forest" : "border-transparent bg-forest"),
        !onForest && (scrolled ? "border-border" : "border-transparent"),
      )}
    >
      <div className="page-x flex h-[4.5rem] items-center gap-6">
        <Link to="/" aria-label={t("site.nav.home", "DATA+ Academy, home")} className="shrink-0 rounded-md">
          <Brand tone={onForest ? "reversed" : "forest"} className="max-sm:[&>span]:hidden" />
        </Link>

        <nav aria-label={t("site.nav.label", "Main")} className="mx-auto hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((link) => {
              const active = !link.to.includes("#") && pathname.startsWith(link.to);
              return (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-10 items-center rounded-md px-3.5 text-[0.9375rem] font-medium transition-colors",
                      onForest ? "text-white/85 hover:text-white" : "text-slate-green hover:text-forest",
                      active && (onForest ? "text-white" : "font-semibold text-forest"),
                    )}
                  >
                    {t(link.key, link.label)}
                    {active && <span aria-hidden className={cn("absolute inset-x-3.5 bottom-1 h-0.5", onForest ? "bg-lime" : "bg-forest")} />}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <div className={cn("hidden sm:block", onForest && "[&_button:hover]:bg-white/10 [&_button:hover]:text-white [&_button]:text-white/85")}>
            <LanguageSelector />
          </div>
          {dashboard ? (
            <Button asChild variant={onForest ? "accent" : "default"}>
              <Link to={dashboard}>{t("site.nav.dashboard", "My dashboard")}</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className={cn("hidden sm:inline-flex", onForest && "text-white hover:bg-white/10")}>
                <Link to="/auth">{t("site.nav.login", "Log in")}</Link>
              </Button>
              <Button asChild variant={onForest ? "accent" : "default"}>
                <Link to="/signup">{t("site.nav.signup", "Get started")}</Link>
              </Button>
            </>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("site.nav.openMenu", "Open menu")}
                className={cn("-mr-2 lg:hidden", onForest && "text-white hover:bg-white/10")}
              >
                <Menu className="!size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="on-forest flex w-full flex-col border-0 bg-forest px-6 pb-8 pt-5 text-white sm:max-w-sm [&>button]:right-5 [&>button]:top-5 [&>button]:text-white">
              <SheetTitle className="sr-only">{t("site.nav.menu", "Menu")}</SheetTitle>
              <SheetDescription className="sr-only">{t("site.nav.label", "Main")}</SheetDescription>
              <Brand tone="reversed" />
              <nav aria-label={t("site.nav.menu", "Menu")} className="mt-10">
                <ul className="divide-y divide-white/10 border-y border-white/10">
                  {links.map((link) => (
                    <li key={link.to}>
                      <SheetClose asChild>
                        <Link to={link.to} className="flex h-14 items-center font-display text-xl font-semibold tracking-[-0.02em]">
                          {t(link.key, link.label)}
                        </Link>
                      </SheetClose>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="mt-6 self-start [&_button:hover]:bg-white/10 [&_button:hover]:text-white [&_button]:-ml-3 [&_button]:text-white/85 sm:hidden">
                <LanguageSelector />
              </div>
              <div className="mt-auto grid gap-3 pt-8">
                {dashboard ? (
                  <Button asChild variant="accent" size="lg"><Link to={dashboard}>{t("site.nav.dashboard", "My dashboard")}</Link></Button>
                ) : (
                  <>
                    <Button asChild variant="accent" size="lg"><Link to="/signup">{t("site.nav.signup", "Get started")}</Link></Button>
                    <Button asChild variant="onForest" size="lg"><Link to="/auth">{t("site.nav.login", "Log in")}</Link></Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
