import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, Clock, MapPin, Pencil, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CourseThumb } from "@/features/learning/CourseThumb";
import { formatPrice } from "@/services/paymentService";
import { cn } from "@/lib/utils";

export type CourseCardData = {
  id: string;
  title: string;
  description?: string | null;
  summary?: string | null;
  thumbnail_url?: string | null;
  category?: string | null;
  level?: string | null;
  duration?: string | null;
  mode?: string | null;
  price?: number | null;
  is_free?: boolean | null;
  currency?: string | null;
  profiles?: { full_name: string | null } | null;
};

const sentence = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
export const isPaidCourse = (course: Pick<CourseCardData, "is_free" | "price">) => course.is_free === false && !!course.price && course.price > 0;

/**
 * The course card used everywhere a course is offered: landing page,
 * catalogue and the teacher's own list. The whole card opens the course; the
 * footer holds the one action that applies to this visitor.
 */
export function CourseCard({
  course, isEnrolled = false, enrolling = false, showPrice = true, onEnroll, onBuy, onEdit, headingLevel: Heading = "h3", className,
}: {
  course: CourseCardData;
  isEnrolled?: boolean;
  enrolling?: boolean;
  showPrice?: boolean;
  /** Free courses: enrol straight from the card. */
  onEnroll?: () => void;
  /** Paid courses: open the payment step. */
  onBuy?: () => void;
  onEdit?: () => void;
  headingLevel?: "h2" | "h3";
  className?: string;
}) {
  const { t } = useTranslation();
  const paid = isPaidCourse(course);
  const summary = (course.summary?.trim() || course.description?.trim() || "").replace(/<[^>]+>/g, "");
  const kicker = [course.category, course.level && sentence(course.level)].filter(Boolean).join(" · ");
  const action = isEnrolled ? null : paid ? onBuy : onEnroll;

  return (
    <article className={cn("group surface-interactive relative flex h-full flex-col overflow-hidden focus-within:border-eucalyptus", className)}>
      <CourseThumb src={course.thumbnail_url} title={course.title} category={course.category} className="aspect-[16/10] rounded-none border-b" />

      <div className="flex flex-1 flex-col p-5">
        {kicker && <p className="text-meta truncate">{kicker}</p>}
        <Heading className="mt-1.5 font-display text-[1.0625rem] font-semibold leading-snug tracking-[-0.015em] text-forest">
          <Link
            to={`/course/${course.id}`}
            className="line-clamp-2 rounded-sm outline-none decoration-eucalyptus/70 decoration-[1.5px] underline-offset-4 after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2 group-hover:underline"
          >
            {course.title}
          </Link>
        </Heading>
        {summary && <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{summary}</p>}

        {(course.duration || course.mode || course.profiles?.full_name) && (
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem] leading-5 text-slate-green">
            {course.duration && <li className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-eucalyptus" aria-hidden />{course.duration}</li>}
            {course.mode && <li className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-eucalyptus" aria-hidden />{sentence(course.mode)}</li>}
            {course.profiles?.full_name && <li className="flex min-w-0 items-center gap-1.5"><User className="h-3.5 w-3.5 shrink-0 text-eucalyptus" aria-hidden /><span className="truncate">{course.profiles.full_name}</span></li>}
          </ul>
        )}

        {(showPrice || action || onEdit) && (
          <div className="mt-auto pt-5">
            <div className="flex min-h-[3.25rem] items-end justify-between gap-3 border-t pt-4">
              {showPrice && (
                <p className="tabular self-center font-display text-base font-semibold leading-none text-forest">
                  {isEnrolled ? (
                    <span className="inline-flex items-center gap-1.5 text-sm text-success-ink"><Check className="h-4 w-4" aria-hidden />{t("courseCard.enrolled")}</span>
                  ) : paid ? formatPrice(course.price!, course.currency || "RWF") : t("courseCard.free", "Free")}
                </p>
              )}
              {action && (
                <Button size="sm" className="relative z-10" disabled={enrolling} onClick={action}>
                  {enrolling ? t("courseCard.enrolling", "Enrolling...") : t("courseCard.enrol", "Enrol")}
                </Button>
              )}
              {onEdit && (
                <Button size="sm" variant="outline" className="relative z-10 ml-auto" onClick={onEdit}>
                  <Pencil />
                  {t("common.edit", "Edit")}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="surface overflow-hidden" aria-hidden>
      <div className="aspect-[16/10] animate-pulse bg-forest/[0.07]" />
      <div className="space-y-3 p-5">
        <div className="h-3.5 w-1/3 animate-pulse rounded bg-forest/[0.07]" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-forest/[0.07]" />
        <div className="h-10 animate-pulse rounded bg-forest/[0.07]" />
        <div className="h-9 animate-pulse rounded bg-forest/[0.07]" />
      </div>
    </div>
  );
}
