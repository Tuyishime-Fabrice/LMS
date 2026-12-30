import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { ArrowRight, ClipboardList, Download, ExternalLink, FileText, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SkeletonBlock } from "@/components/shell/page";
import type { LessonType } from "./api";
import { useDateLocale } from "./hooks";
import { PdfReader } from "./PdfReader";
import { QuizPanel } from "./QuizPanel";
import { VideoLesson } from "./VideoLesson";

export type LessonContent = {
  id: string;
  title: string;
  type: LessonType;
  contentUrl: string | null;
  description: string | null;
  dueDate?: string | null;
  lastPosition?: number;
};

/** What a lesson holds: video, reading, link, quiz or assignment. */
export function LessonBody({ lesson, fileUrl, fileLoading, preview, onQuizPassed, onPosition }: {
  lesson: LessonContent; fileUrl: string | null; fileLoading: boolean; preview: boolean;
  onQuizPassed: () => void; onPosition: (seconds: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useDateLocale();
  const [readerFailed, setReaderFailed] = useState(false);
  useEffect(() => setReaderFailed(false), [lesson.id]);

  const docUrl = fileUrl || (lesson.type !== "video" ? lesson.contentUrl : null);
  const looksLikePdf = Boolean(docUrl) && (lesson.type === "pdf" || /\.pdf(\?|$)/i.test(docUrl || ""));

  if (lesson.type === "quiz") {
    return <QuizPanel lessonId={lesson.id} preview={preview} onPassed={onQuizPassed} />;
  }

  return (
    <div className="space-y-6">
      {lesson.type === "video" && lesson.contentUrl && (
        <VideoLesson url={lesson.contentUrl} title={lesson.title} startAt={lesson.lastPosition} onPosition={preview ? undefined : onPosition} />
      )}

      {lesson.type === "assignment" && (
        <div className="surface flex flex-wrap items-center gap-4 p-5">
          <ClipboardList className="h-6 w-6 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0 flex-1 max-sm:basis-[70%]">
            <p className="text-card-title">{t("room.assignment.title", "Submit your work")}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {lesson.dueDate
                ? t("room.assignment.due", "Due {{date}}", { date: format(new Date(lesson.dueDate), "EEEE d MMMM, HH:mm", { locale }) })
                : t("room.assignment.noDue", "Upload your file or share a link when you are ready.")}
            </p>
          </div>
          {!preview && (
            <Button asChild className="max-sm:w-full"><Link to="/student/assignments">{t("room.assignment.cta", "Go to submission")}<ArrowRight /></Link></Button>
          )}
        </div>
      )}

      {lesson.description && (
        <div className="max-w-[68ch]">
          <h2 className="text-section-title">{t("room.about", "About this lesson")}</h2>
          <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-7 text-foreground/85">{lesson.description}</p>
        </div>
      )}

      {lesson.type === "url" && lesson.contentUrl && (
        <div className="surface flex flex-wrap items-center gap-4 p-5">
          <Link2 className="h-6 w-6 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-card-title">{t("room.url.title", "External resource")}</p>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">{lesson.contentUrl}</p>
          </div>
          <Button asChild variant="outline">
            <a href={lesson.contentUrl} target="_blank" rel="noreferrer">{t("room.url.open", "Open in a new tab")}<ExternalLink /></a>
          </Button>
        </div>
      )}

      {lesson.type !== "url" && (fileLoading ? (
        <SkeletonBlock className="h-[50vh]" />
      ) : docUrl ? (
        looksLikePdf && !readerFailed ? (
          <section aria-label={t("room.reading", "Reading material")}>
            {lesson.type === "video" && <h2 className="mb-3 text-section-title">{t("room.attached", "Lesson notes")}</h2>}
            <PdfReader src={docUrl} title={lesson.title} onError={() => setReaderFailed(true)} />
          </section>
        ) : lesson.type !== "video" || fileUrl ? (
          <div className="surface flex flex-wrap items-center gap-4 p-5">
            <FileText className="h-6 w-6 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-card-title">{t("room.file.title", "Lesson document")}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {t("room.file.body", "This file type opens outside the reader.")}
              </p>
            </div>
            <Button asChild variant="outline">
              <a href={docUrl} target="_blank" rel="noreferrer"><Download />{t("reader.open", "Open document")}</a>
            </Button>
          </div>
        ) : null
      ) : lesson.type !== "video" && lesson.type !== "assignment" ? (
        <p className="surface px-5 py-8 text-center text-sm text-muted-foreground">
          {t("room.noContent", "The content for this lesson has not been added yet.")}
        </p>
      ) : null)}
    </div>
  );
}
