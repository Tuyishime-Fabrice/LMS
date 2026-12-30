import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { useDateLocale } from "@/features/learning/hooks";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { ISSUER, verificationUrl, type Certificate } from "./certificate";
import { cn } from "@/lib/utils";

/**
 * On-screen certificate. Sized in container units so the same markup works
 * as a small card and as a large preview.
 */
export function CertificatePreview({ certificate, className }: { certificate: Certificate; className?: string }) {
  const { t } = useTranslation();
  const locale = useDateLocale();
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!certificate.code) { setQr(null); return; }
    void import("qrcode").then((QRCode) =>
      QRCode.toDataURL(verificationUrl(certificate.code!), { margin: 0, width: 320, color: { dark: "#123D35", light: "#FFFFFF" } }))
      .then((data) => { if (active) setQr(data); });
    return () => { active = false; };
  }, [certificate.code]);

  const facts = [
    [t("certificate.date", "Date of issue"), format(new Date(certificate.issuedAt), "d MMMM yyyy", { locale })],
    [t("certificate.authority", "Issuing authority"), ISSUER],
    ...(certificate.number ? [[t("certificate.number", "Certificate no."), certificate.number]] : []),
  ];

  return (
    <div className={cn("w-full", className)} style={{ containerType: "inline-size" }}>
      <div className="relative flex aspect-[297/210] w-full overflow-hidden bg-ivory text-left" style={{ fontSize: "1.35cqw" }}>
        <div className="flex min-w-0 flex-1 flex-col pb-[7%] pl-[8.1%] pr-[6%] pt-[7.4%]">
          <Logo className="h-[4.4cqw] self-start" />
          <p className="mt-[8.6cqw] text-[1.5em] font-semibold leading-none text-forest">{t("certificate.title", "Certificate of completion")}</p>
          <p className="mt-[1.4em] text-[1em] leading-none text-muted-foreground">{t("certificate.awardedTo", "This certificate is awarded to")}</p>
          <p className="mt-[0.45em] text-balance font-display text-[3.5em] font-semibold leading-[1.1] tracking-[-0.03em] text-forest">{certificate.holderName}</p>
          <p className="mt-[2.4em] text-[1em] leading-none text-muted-foreground">{t("certificate.for", "for successfully completing the programme")}</p>
          <p className="mt-[0.6em] line-clamp-2 font-display text-[1.75em] font-semibold leading-[1.25] tracking-[-0.015em] text-forest">{certificate.courseTitle}</p>
          <dl className="mt-auto grid grid-cols-3 gap-[1em] border-t border-forest/15 pt-[1.3em]">
            {facts.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-[0.8em] leading-tight text-muted-foreground">{label}</dt>
                <dd className="mt-[0.35em] text-[0.95em] font-semibold leading-tight text-forest">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative w-[28.3%] shrink-0 overflow-hidden bg-forest">
          <LogoMark className="absolute left-[16.7%] top-[10.5%] h-[50.5%] max-w-none !fill-[#1B5049]" />
          {certificate.code && (
            <div className="absolute bottom-[10%] left-[16.7%]">
              <div className="w-[11.4cqw] rounded-[0.4em] bg-white p-[0.8em]">
                {qr ? <img src={qr} alt="" className="block w-full" /> : <div className="aspect-square w-full bg-muted" />}
              </div>
              <p className="mt-[0.9em] text-[0.9em] font-semibold leading-none text-white">{t("certificate.scan", "Scan to verify")}</p>
            </div>
          )}
        </div>
        {certificate.status === "revoked" && (
          <div className="absolute inset-0 flex items-center justify-center bg-ivory/85">
            <span className="rounded-[0.15em] border-[0.09em] border-destructive bg-ivory px-[0.6em] py-[0.25em] font-display text-[3.4em] font-semibold leading-none text-destructive">
              {t("certificate.revoked", "Revoked")}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
