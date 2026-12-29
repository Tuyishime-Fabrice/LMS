import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Brand } from "@/components/shell/Brand";

const columns = [
  {
    key: "site.footer.learn", title: "Learn",
    links: [
      { key: "site.footer.allCourses", label: "All courses", to: "/courses" },
      { key: "site.footer.bundles", label: "Course bundles", to: "/bundles" },
      { key: "site.footer.exhibition", label: "Capstone exhibition", to: "/exhibition" },
      { key: "site.footer.verify", label: "Verify a certificate", to: "/verify" },
    ],
  },
  {
    key: "site.footer.academy", title: "Academy",
    links: [
      { key: "site.footer.about", label: "About", to: "/about" },
      { key: "site.footer.contact", label: "Contact", to: "/contact" },
      { key: "site.footer.login", label: "Log in", to: "/auth" },
      { key: "site.footer.signup", label: "Create an account", to: "/signup" },
    ],
  },
];

const social = [
  { label: "LinkedIn", href: "https://www.linkedin.com/company/data-consultant-ltd/" },
  { label: "X (Twitter)", href: "https://x.com/dataplusco" },
  { label: "Instagram", href: "https://www.instagram.com/dataplus_rwanda/" },
];

const linkClass = "text-[0.9375rem] text-white/75 transition-colors hover:text-lime";

export function SiteFooter() {
  const { t } = useTranslation();
  return (
    <footer className="on-forest mt-auto bg-forest-deep text-white">
      <div className="page-x grid gap-x-8 gap-y-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr] lg:py-20">
        <div className="sm:col-span-2 lg:col-span-1">
          <Brand tone="reversed" />
          <p className="mt-5 max-w-xs text-[0.9375rem] leading-7 text-white/75">
            {t("site.footer.about1", "Empowering Africa's workforce with practical data, AI and project management skills.")}
          </p>
          <img
            src="/images/trust-seal.webp"
            alt={t("site.footer.seal", "DBI Certified EdTech trust seal")}
            width={112}
            height={112}
            loading="lazy"
            className="-ml-2 mt-6 h-28 w-28 object-contain"
          />
        </div>
        {columns.map((column) => (
          <nav key={column.key} aria-label={t(column.key, column.title)}>
            <h2 className="text-sm font-semibold text-white">{t(column.key, column.title)}</h2>
            <ul className="mt-4 space-y-3">
              {column.links.map((link) => (
                <li key={link.to}><Link to={link.to} className={linkClass}>{t(link.key, link.label)}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
        <div>
          <h2 className="text-sm font-semibold text-white">{t("site.footer.connect", "Connect")}</h2>
          <ul className="mt-4 space-y-3">
            <li><a href="mailto:info@dataplusrwanda.com" className={linkClass}>info@dataplusrwanda.com</a></li>
            {social.map((item) => (
              <li key={item.href}><a href={item.href} target="_blank" rel="noopener noreferrer" className={linkClass}>{item.label}</a></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="page-x flex flex-col gap-3 py-6 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} DataPlus Labs. {t("site.footer.rights", "All rights reserved.")}</p>
          <div className="flex gap-6">
            <Link to="/privacy-policy" className="transition-colors hover:text-lime">{t("site.footer.privacy", "Privacy policy")}</Link>
            <Link to="/terms-of-service" className="transition-colors hover:text-lime">{t("site.footer.terms", "Terms of service")}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
