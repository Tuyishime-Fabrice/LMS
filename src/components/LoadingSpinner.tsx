import { useTranslation } from "react-i18next";
import { PlusMark } from "@/components/brand/Logo";

/** Full-page loading state: the pieces of the DATA+ plus, arriving in turn. */
const LoadingSpinner = () => {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex min-h-svh items-center justify-center bg-background">
      <PlusMark animated className="h-10" />
      <span className="sr-only">{t("common.loading", "Loading...")}</span>
    </div>
  );
};

export default LoadingSpinner;
