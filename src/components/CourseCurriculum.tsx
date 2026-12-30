import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, Lock, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressBar, StatusPill } from "@/components/shell/page";
import { lessonTypes } from "@/features/learning/lessonTypes";
import type { LessonType } from "@/features/learning/api";
import { cn } from "@/lib/utils";

interface Lesson {
  id: string;
  title: string;
  content_type: string;
  duration?: number;
  order_index: number;
  is_completed?: boolean;
  is_preview?: boolean;
}

interface Chapter {
  id: string;
  title: string;
  order_index: number;
  lessons: Lesson[];
  total_duration?: number;
  is_preview?: boolean;
}

interface CourseCurriculumProps {
  chapters: Chapter[];
  currentLessonId?: string;
  onLessonClick: (lessonId: string) => void;
  welcomeVideoUrl?: string;
  onSelectWelcome?: () => void;
  isWelcomeSelected?: boolean;
  isPaidCourse?: boolean;
  hasAccess?: boolean;
  /** Learners see how far they are; everyone else sees only what is inside. */
  showProgress?: boolean;
}

export function formatDuration(minutes?: number) {
  if (!minutes) return "";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(" ");
}

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** The full outline of a course. Chapters open in place; locked lessons stay listed. */
export function CourseCurriculum({
  chapters, currentLessonId, onLessonClick, welcomeVideoUrl, onSelectWelcome, isWelcomeSelected,
  isPaidCourse = false, hasAccess = true, showProgress = false,
}: CourseCurriculumProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(chapters.filter((chapter, index) => index === 0 || chapter.is_preview).map((chapter) => chapter.id)),
  );
  const allOpen = chapters.every((chapter) => expanded.has(chapter.id));

  const toggleChapter = (chapterId: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(chapterId)) next.add(chapterId);
      return next;
    });
  };

  const isLessonLocked = (chapter: Chapter, lesson: Lesson) =>
    isPaidCourse && !hasAccess && !chapter.is_preview && !lesson.is_preview;

  const total = chapters.reduce((sum, chapter) => sum + chapter.lessons.length, 0);
  const completed = chapters.reduce((sum, chapter) => sum + chapter.lessons.filter((lesson) => lesson.is_completed).length, 0);
  const minutes = chapters.reduce((sum, chapter) => sum + (chapter.total_duration || 0), 0);

  return (
    <section aria-labelledby="course-curriculum">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 id="course-curriculum" className="text-section-title">Course content</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {[plural(chapters.length, "chapter"), plural(total, "lesson"), formatDuration(minutes)].filter(Boolean).join(", ")}
          </p>
        </div>
        {chapters.length > 1 && (
          <Button variant="ghost" size="sm" onClick={() => setExpanded(allOpen ? new Set() : new Set(chapters.map((chapter) => chapter.id)))}>
            {allOpen ? "Close all" : "Open all"}
          </Button>
        )}
      </div>

      {showProgress && total > 0 && (
        <div className="mb-4 flex items-center gap-4">
          <ProgressBar value={(completed / total) * 100} label="Course progress" />
          <span className="tabular shrink-0 text-sm font-medium text-slate-green">{completed} of {total} done</span>
        </div>
      )}

      <div className="surface divide-y overflow-hidden">
        {welcomeVideoUrl && (
          <button
            type="button"
            onClick={onSelectWelcome}
            aria-current={isWelcomeSelected || undefined}
            className={cn("flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-leaf/50", isWelcomeSelected && "bg-leaf/70 hover:bg-leaf/70")}
          >
            <PlayCircle className="h-5 w-5 shrink-0 text-eucalyptus" aria-hidden />
            <span className="min-w-0 flex-1 text-sm font-semibold text-forest">Welcome video</span>
            <StatusPill tone="lime">Start here</StatusPill>
          </button>
        )}

        {chapters.map((chapter, index) => {
          const isOpen = expanded.has(chapter.id);
          const done = chapter.lessons.filter((lesson) => lesson.is_completed).length;
          const locked = isPaidCourse && !hasAccess && !chapter.is_preview;
          const meta = [
            plural(chapter.lessons.length, "lesson"),
            formatDuration(chapter.total_duration),
            showProgress && !locked && chapter.lessons.length > 0 && `${done} done`,
          ].filter(Boolean).join(", ");

          return (
            <div key={chapter.id}>
              <h3>
                <button
                  type="button"
                  onClick={() => toggleChapter(chapter.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-leaf/50"
                >
                  <span aria-hidden className="tabular w-5 shrink-0 font-display text-lg font-semibold text-eucalyptus">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.9375rem] font-semibold leading-6 text-forest">{chapter.title}</span>
                    <span className="tabular block text-meta">{meta}</span>
                  </span>
                  {isPaidCourse && !hasAccess && chapter.is_preview && <StatusPill tone="green" className="max-sm:hidden">Free preview</StatusPill>}
                  {locked && <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Locked" />}
                  <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200", isOpen && "rotate-180")} aria-hidden />
                </button>
              </h3>

              {isOpen && chapter.lessons.length > 0 && (
                <ul className="border-t bg-background/50 py-1.5">
                  {chapter.lessons.map((lesson) => {
                    const lessonLocked = isLessonLocked(chapter, lesson);
                    const active = currentLessonId === lesson.id;
                    const type = lessonTypes[lesson.content_type as LessonType] || lessonTypes.document;
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => onLessonClick(lesson.id)}
                          disabled={lessonLocked}
                          aria-current={active || undefined}
                          className={cn(
                            "relative flex w-full items-center gap-4 px-5 py-2.5 text-left text-sm transition-colors enabled:hover:bg-leaf/70",
                            active && "bg-leaf",
                          )}
                        >
                          {active && <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-forest" />}
                          <type.icon className={cn("h-[1.125rem] w-[1.125rem] shrink-0", active ? "text-forest" : "text-eucalyptus")} aria-hidden />
                          <span className={cn("min-w-0 flex-1 leading-6", lessonLocked ? "text-muted-foreground" : active ? "font-semibold text-forest" : "text-foreground/90")}>
                            {lesson.title}
                            <span className="sr-only">, {t(type.key, type.label)}{lessonLocked ? ", locked" : lesson.is_completed ? ", completed" : ""}</span>
                          </span>
                          {!chapter.is_preview && lesson.is_preview && isPaidCourse && !hasAccess && <StatusPill tone="green">Free</StatusPill>}
                          {lesson.duration ? <span className="tabular shrink-0 text-meta">{lesson.duration} min</span> : null}
                          {lessonLocked && <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70" aria-hidden />}
                          {lesson.is_completed && <Check className="h-4 w-4 shrink-0 text-success" strokeWidth={2.5} aria-hidden />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
        {chapters.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted-foreground">The lessons for this course are being prepared.</p>}
      </div>
    </section>
  );
}
