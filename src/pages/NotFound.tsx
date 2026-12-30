import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", pathname);
  }, [pathname]);

  return (
    <SiteLayout>
      <div className="page-x py-24 lg:py-36">
        <p className="text-base font-medium text-muted-foreground">{t("notFound.code", "Error 404")}</p>
        <h1 className="text-display mt-3 max-w-2xl text-forest !text-[2.5rem] sm:!text-[3.75rem]">{t("notFound.title", "This page isn't here")}</h1>
        <p className="text-lead mt-5 max-w-lg">{t("notFound.body", "The link may be old, or the address may have a typing mistake.")}</p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg"><Link to="/">{t("notFound.home", "Go to the home page")}</Link></Button>
          <Button asChild size="lg" variant="outline"><Link to="/courses">{t("site.footer.allCourses", "All courses")}</Link></Button>
        </div>
      </div>
    </SiteLayout>
  );
};

export default NotFound;
