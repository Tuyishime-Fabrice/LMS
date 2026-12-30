import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Check, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, StatusPill } from "@/components/shell/page";
import { useToast } from "@/hooks/use-toast";
import { recordLessonVisit, resolveLessonFileUrl, setLessonCompleted, type LessonType } from "@/features/learning/api";
import { LessonBody } from "@/features/learning/LessonBody";
import { lessonTypes } from "@/features/learning/lessonTypes";

interface CourseContentPlayerProps {
  lesson: {
    id: string;
    title: string;
    description?: string;
    content_type: string;
    content_url: string;
    file_url?: string;
    duration?: number;
    is_completed?: boolean;
  };
  studentId?: string;
  onComplete?: () => void;
  onQuizPassed?: () => void;
  /** Teachers, admins and visitors see the lesson, but no progress is saved. */
  isPreviewMode?: boolean;
}

/** One lesson shown on the course page, with the same viewer as the learning room. */
export function CourseContentPlayer({ lesson, studentId, onComplete, onQuizPassed, isPreviewMode = false }: CourseContentPlayerProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const type = lesson.content_type as LessonType;
  const meta = lessonTypes[type] || lessonTypes.document;

  const file = useQuery({
    queryKey: ["lesson-file", lesson.id, lesson.file_url],
    enabled: Boolean(lesson.file_url),
    queryFn: () => resolveLessonFileUrl(lesson.file_url),
    staleTime: 50 * 60_000,
  });

  // Remember the visit without touching completion (opening a finished
  // lesson used to write it back as unfinished).
  useEffect(() => {
    if (studentId && !isPreviewMode) void recordLessonVisit(lesson.id);
  }, [lesson.id, studentId, isPreviewMode]);

  const markComplete = async () => {
    if (!studentId) return;
    try {
      setSaving(true);
      await setLessonCompleted(studentId, lesson.id, true);
      toast({ title: "Lesson completed", description: "Your progress has been saved." });
      onComplete?.();
    } catch (error) {
      console.error("Error marking progress:", error);
      toast({ title: "Your progress could not be saved", description: "Try again in a moment.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="font-display text-xl font-semibold leading-7 tracking-[-0.02em] text-forest">{lesson.title}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-meta">
            <meta.icon className="h-4 w-4 text-eucalyptus" aria-hidden />
            {t(meta.key, meta.label)}{lesson.duration ? `, ${lesson.duration} min` : ""}
          </p>
        </div>
        {studentId && !isPreviewMode && lesson.content_type !== "quiz" ? (
          lesson.is_completed
            ? <StatusPill tone="green" icon={Check} className="self-start">Completed</StatusPill>
            : <Button variant="outline" size="sm" className="self-start" onClick={markComplete} disabled={saving}><Check />{saving ? "Saving..." : "Mark as complete"}</Button>
        ) : (
          <StatusPill className="self-start">{studentId ? "Preview, progress is not saved" : "Free preview"}</StatusPill>
        )}
      </div>

      {type === "quiz" && !studentId ? (
        <EmptyState
          icon={ListChecks}
          title="Sign in to take this quiz"
          description="Your answers and score are saved to your account."
          action={<Button asChild><Link to="/auth">Sign in</Link></Button>}
        />
      ) : (
        <LessonBody
          lesson={{ id: lesson.id, title: lesson.title, type, contentUrl: lesson.content_url || null, description: lesson.description || null }}
          fileUrl={file.data || null}
          fileLoading={file.isLoading}
          preview={isPreviewMode}
          onQuizPassed={() => onQuizPassed?.()}
          onPosition={() => {}}
        />
      )}
    </div>
  );
}
