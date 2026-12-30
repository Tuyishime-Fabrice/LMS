import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** Header, content and footer for every public page. */
export function SiteLayout({ children, overForest = false, className }: { children: ReactNode; overForest?: boolean; className?: string }) {
  const { t } = useTranslation();
  const { hash, pathname } = useLocation();

  // In-page links from other routes land on their section; new pages start at the top.
  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo(0, 0);
  }, [hash, pathname]);

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-lime focus:px-4 focus:py-2 focus:font-semibold focus:text-forest">
        {t("site.skip", "Skip to content")}
      </a>
      <SiteHeader overForest={overForest} />
      <main id="content" className={cn("flex-1", className)}>{children}</main>
      <SiteFooter />
    </div>
  );
}

/** Opening block of an inner page: one heading, one supporting line, optional tools. */
export function PageIntro({ title, description, children, className }: { title: ReactNode; description?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("page-x pb-10 pt-12 sm:pt-16 lg:pb-12 lg:pt-20", className)}>
      <h1 className="text-display max-w-4xl text-forest !text-[2.5rem] sm:!text-[3.5rem]">{title}</h1>
      {description && <p className="text-lead mt-5 max-w-2xl">{description}</p>}
      {children}
    </div>
  );
}
