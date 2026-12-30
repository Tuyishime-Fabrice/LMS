import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { LanguageSelector } from "@/components/LanguageSelector";
import { Brand } from "@/components/shell/Brand";

/** Frame for every page around an account: sign in, sign up, password, email, approval. */
export function AuthLayout({ title, lead, backTo, backLabel, footer, children }: {
  title: ReactNode; lead?: ReactNode; backTo?: string; backLabel?: string; footer?: ReactNode; children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex min-h-svh flex-col px-5 sm:px-10">
        <header className="flex h-[4.5rem] shrink-0 items-center justify-between">
          <Link to="/" className="rounded-md"><Brand /></Link>
          <LanguageSelector />
        </header>
        <main className="mx-auto flex w-full max-w-[27rem] flex-1 flex-col justify-center pb-16 pt-8">
          {backTo && (
            <Link to={backTo} className="mb-6 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-slate-green transition-colors hover:text-forest">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              {backLabel}
            </Link>
          )}
          <h1 className="text-heading">{title}</h1>
          {lead && <p className="mt-2.5 text-base leading-7 text-muted-foreground">{lead}</p>}
          <div className="mt-8">{children}</div>
          {footer && <p className="mt-8 text-center text-sm text-muted-foreground">{footer}</p>}
        </main>
      </div>

      <aside className="on-forest sticky top-0 hidden h-svh flex-col items-center justify-center overflow-hidden bg-forest px-12 lg:flex">
        <img
          src="/images/photos/reading-python.webp"
          alt={t("auth.asideImage", "A student reading a Python book in a library")}
          className="d-frame aspect-[0.93] w-full object-cover object-[50%_42%]"
          style={{ maxWidth: "min(27rem, 56svh)" }}
        />
        <p className="mt-10 max-w-md text-balance text-center font-display text-2xl font-semibold leading-snug text-white">
          {t("auth.aside", "Practical data and AI skills, finished with a capstone you can show.")}
        </p>
      </aside>
    </div>
  );
}
