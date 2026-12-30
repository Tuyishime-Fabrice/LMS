import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { COVER_FACE, coverLead, coverRatio, coverScene, coverTitle, coverTone, type CoverPerson, type CoverTone } from "@/features/courses/coverArt";
import { coverFamily } from "@/features/courses/coverFamily";
import { useFamilyLabels } from "@/features/courses/useFamilyLabels";
import { cn } from "@/lib/utils";
import { useDateLocale } from "./hooks";

/** `n` design units of the 1600 by 1000 artwork, scaled to the tile (see `.course-cover` in index.css). */
const u = (n: number) => `calc(${n} * var(--cover-u))`;

function Circles({ tone }: { tone: CoverTone }) {
  return (
    <>
      <span className={cn("absolute rounded-full", tone === "lime" ? "bg-cover-sage/30" : "bg-cover-lime/15")} style={{ width: u(900), height: u(900), right: u(-100), bottom: u(-50) }} />
      <span className={cn("absolute rounded-full", tone === "lime" ? "bg-cover-lime" : "bg-cover-sage")} style={{ width: u(700), height: u(700), right: 0, bottom: u(50) }} />
    </>
  );
}

function Person({ person, sizes, style }: { person: CoverPerson; sizes: string; style: CSSProperties }) {
  const ratio = coverRatio(person);
  return (
    <img
      src={`/covers/${person}-480.webp`}
      srcSet={`/covers/${person}-480.webp ${Math.round(480 * ratio)}w, /covers/${person}-900.webp ${Math.round(900 * ratio)}w`}
      sizes={sizes}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      className="absolute max-w-none"
      style={style}
    />
  );
}

/**
 * Course cover in the style of the course images on dataplusrwanda.com: dark green, two circles,
 * a person, and the course title with its subject in lime. It is drawn from the title and category
 * (rules in `coverArt.ts`), so every course gets one, including courses added later.
 * The white label shows the month of the next cohort when `start` is given, else the subject:
 * a date is never part of a picture, so it cannot go out of date.
 * `compact` (small tiles beside a title) shows the person's face without text.
 */
export function CourseThumb({ title, category, start, compact = false, className }: { title: string; category?: string | null; start?: string | null; compact?: boolean; className?: string }) {
  const { t } = useTranslation();
  const labels = useFamilyLabels();
  const locale = useDateLocale();
  const family = coverFamily({ title, category });

  if (compact) {
    const person = coverLead({ title, category });
    const face = COVER_FACE[person];
    const height = face.zoom * 100;
    const width = height * coverRatio(person);
    return (
      <div aria-hidden className={cn("course-cover rounded-lg", className)} data-cover={family}>
        <span className={cn("absolute left-1/2 top-[12cqh] h-[110cqh] w-[110cqh] -translate-x-1/2 rounded-full", coverTone(person) === "lime" ? "bg-cover-lime" : "bg-cover-sage")} />
        <Person person={person} sizes="120px" style={{ height: `${height}cqh`, width: `${width}cqh`, left: `calc(50cqw - ${(width * face.x).toFixed(1)}cqh)`, top: `${(8 - height * face.top).toFixed(1)}cqh` }} />
      </div>
    );
  }

  const scene = coverScene({ title, category });
  const { size, lines } = coverTitle(title);
  const startDate = start ? new Date(start) : null;
  const month = startDate && !Number.isNaN(startDate.getTime()) ? format(startDate, "MMMM yyyy", { locale }) : null;
  const label = month ? month.charAt(0).toUpperCase() + month.slice(1) : labels[family];

  return (
    <div aria-hidden className={cn("course-cover rounded-lg", className)} data-cover={family}>
      <Circles tone={scene.tone} />
      {scene.people.map(({ person, right, bottom, width, height }) => (
        <Person key={person} person={person} sizes="(min-width: 640px) 220px, 50vw" style={{ width: u(width), height: u(height), right: u(right), bottom: u(bottom) }} />
      ))}
      <div className="course-cover-text">
        <p className="course-cover-title" style={{ fontSize: `calc(${size} * var(--cover-t))` }}>
          {lines.map((line, index) => (
            <span key={index} className="block">
              {line.map((part, at) => <span key={at} className={part.lit ? "text-cover-lime" : undefined}>{part.text}</span>)}
            </span>
          ))}
        </p>
        <p className="course-cover-kind">{t("cover.kind", "Professional Training")}</p>
        <p className="course-cover-label">{label}</p>
        <img src="/brand/dataplus-logo-light.svg" alt="" className="course-cover-logo" loading="lazy" decoding="async" />
      </div>
    </div>
  );
}
