import { supabase } from "@/integrations/supabase/client";
import { db } from "@/features/learning/api";

export type Certificate = {
  id: string;
  courseId: string;
  courseTitle: string;
  holderName: string;
  number: string | null;
  code: string | null;
  issuedAt: string;
  status: "approved" | "revoked" | "pending" | "rejected";
  /** A file uploaded by an admin before certificates were generated. */
  legacyFileUrl: string | null;
  source: "auto" | "manual";
};

export function verificationUrl(code: string) {
  return `${window.location.origin}/verify/${code}`;
}

export function formatCode(code: string) {
  return code.replace(/(.{4})(?=.)/g, "$1-");
}

export async function fetchMyCertificates(userId: string, holderName: string): Promise<Certificate[]> {
  // New columns are read through the loose handle so the page still works
  // (showing uploaded certificates) before the migration is applied.
  let result = await db.from("certificates")
    .select("id, course_id, status, certificate_url, completion_date, approved_at, certificate_number, verification_code, issued_at, issue_source, courses ( title )")
    .eq("student_id", userId).in("status", ["approved", "revoked"]).order("completion_date", { ascending: false });
  if (result.error) {
    result = await supabase.from("certificates")
      .select("id, course_id, status, certificate_url, completion_date, approved_at, courses ( title )")
      .eq("student_id", userId).eq("status", "approved").order("completion_date", { ascending: false });
  }
  if (result.error) throw result.error;
  return ((result.data as Array<Record<string, unknown>> | null) || []).map((row) => ({
    id: row.id as string,
    courseId: row.course_id as string,
    courseTitle: (row.courses as { title: string } | null)?.title || "",
    holderName,
    number: (row.certificate_number as string | null) ?? null,
    code: (row.verification_code as string | null) ?? null,
    issuedAt: (row.issued_at || row.approved_at || row.completion_date) as string,
    status: row.status as Certificate["status"],
    legacyFileUrl: (row.certificate_url as string | null) || null,
    source: (row.issue_source as "auto" | "manual") || "manual",
  }));
}

async function imageDataUrl(path: string): Promise<{ data: string; width: number; height: number } | null> {
  try {
    const blob = await (await fetch(path)).blob();
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const size = await new Promise<{ width: number; height: number }>((resolve) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => resolve({ width: 1, height: 1 });
      image.src = data;
    });
    return { data, ...size };
  } catch {
    return null;
  }
}

/** Loads a font file as the base64 text jsPDF expects. */
async function fontData(path: string): Promise<string | null> {
  try {
    const response = await fetch(path);
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = "";
    for (let start = 0; start < bytes.length; start += 0x8000) binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
    return btoa(binary);
  } catch {
    return null;
  }
}

type Colour = [number, number, number];
const FOREST: Colour = [18, 61, 53];
const IVORY: Colour = [245, 244, 236];
const MIST: Colour = [201, 211, 203];
const MUTED: Colour = [87, 101, 95];
const SAGE: Colour = [185, 216, 200];

export const ISSUER = "DATA+ Academy";

/**
 * Draws the certificate as a vector A4 landscape PDF and saves it. The layout
 * matches CertificatePreview: the award on ivory, the proof on a forest panel.
 * The PDF and QR libraries are downloaded only when a learner asks for the file.
 */
export async function downloadCertificatePdf(certificate: Certificate, language: string) {
  const [{ jsPDF }, QRCode, regular, semibold, logo, mark] = await Promise.all([
    import("jspdf"),
    import("qrcode"),
    fontData("/fonts/Onest-Regular.ttf"),
    fontData("/fonts/Onest-SemiBold.ttf"),
    imageDataUrl("/images/brand/logo.png"),
    imageDataUrl("/images/brand/mark-on-forest.png"),
  ]);
  const fr = language.startsWith("fr");
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  const W = 297;
  const H = 210;
  const LEFT = 24;
  const PANEL = 213;
  const PANEL_LEFT = PANEL + 14;
  const TEXT_WIDTH = PANEL - LEFT - 18;

  const branded = Boolean(regular && semibold);
  if (regular && semibold) {
    doc.addFileToVFS("Onest-Regular.ttf", regular);
    doc.addFont("Onest-Regular.ttf", "Onest", "normal");
    doc.addFileToVFS("Onest-SemiBold.ttf", semibold);
    doc.addFont("Onest-SemiBold.ttf", "Onest", "bold");
  }
  const type = (weight: "normal" | "bold", size: number, colour: Colour) => {
    doc.setFont(branded ? "Onest" : "helvetica", weight);
    doc.setFontSize(size);
    doc.setTextColor(...colour);
  };

  doc.setFillColor(...IVORY);
  doc.rect(0, 0, W, H, "F");
  doc.setFillColor(...FOREST);
  doc.rect(PANEL, 0, W - PANEL, H, "F");
  if (mark) {
    const height = 106;
    doc.addImage(mark.data, "PNG", PANEL_LEFT, 22, (mark.width / mark.height) * height, height, undefined, "FAST");
  }
  if (logo) {
    const height = 13;
    doc.addImage(logo.data, "PNG", LEFT, 22, (logo.width / logo.height) * height, height, undefined, "FAST");
  }

  type("bold", 17, FOREST);
  doc.text(fr ? "Certificat de réussite" : "Certificate of completion", LEFT, 66);
  type("normal", 11.5, MUTED);
  doc.text(fr ? "Ce certificat est décerné à" : "This certificate is awarded to", LEFT, 75);

  let nameSize = 40;
  type("bold", nameSize, FOREST);
  while (doc.getTextWidth(certificate.holderName) > TEXT_WIDTH && nameSize > 20) { nameSize -= 1; doc.setFontSize(nameSize); }
  doc.text(certificate.holderName, LEFT, 97);

  type("normal", 11.5, MUTED);
  doc.text(fr ? "pour avoir terminé avec succès le programme" : "for successfully completing the programme", LEFT, 114);
  type("bold", 20, FOREST);
  const titleLines = (doc.splitTextToSize(certificate.courseTitle, TEXT_WIDTH) as string[]).slice(0, 2);
  doc.text(titleLines, LEFT, 125, { lineHeightFactor: 1.25 });

  const dateText = new Intl.DateTimeFormat(fr ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(certificate.issuedAt));
  doc.setDrawColor(...MIST);
  doc.setLineWidth(0.3);
  doc.line(LEFT, 170, PANEL - 18, 170);
  const facts: [string, string][] = [
    [fr ? "Date de délivrance" : "Date of issue", dateText],
    [fr ? "Autorité de délivrance" : "Issuing authority", ISSUER],
    ...(certificate.number ? [[fr ? "Certificat n°" : "Certificate no.", certificate.number] as [string, string]] : []),
  ];
  facts.forEach(([label, value], index) => {
    const x = LEFT + index * 60;
    type("normal", 9, MUTED);
    doc.text(label, x, 179);
    type("bold", 11, FOREST);
    doc.text(value, x, 186);
  });

  if (certificate.code) {
    const url = verificationUrl(certificate.code);
    const qr = await QRCode.toDataURL(url, { margin: 0, width: 480, color: { dark: "#123D35", light: "#FFFFFF" } });
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(PANEL_LEFT, 138, 34, 34, 1.6, 1.6, "F");
    doc.addImage(qr, "PNG", PANEL_LEFT + 2.5, 140.5, 29, 29, undefined, "FAST");
    type("bold", 10, [255, 255, 255]);
    doc.text(fr ? "Scannez pour vérifier" : "Scan to verify", PANEL_LEFT, 179);
    type("normal", 7.5, SAGE);
    doc.text(doc.splitTextToSize(url.replace(/^https?:\/\//, ""), W - PANEL_LEFT - 12) as string[], PANEL_LEFT, 184.5, { lineHeightFactor: 1.35 });
  }

  const safe = certificate.courseTitle.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 60);
  doc.save(`DATA-Plus-Certificate-${safe || "course"}.pdf`);
}
