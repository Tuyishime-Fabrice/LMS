import { CourseCurriculum } from "@/components/CourseCurriculum";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CourseThumb } from "@/features/learning/CourseThumb";
import type { CapstoneProjectForm, Chapter, CourseForm } from "./types";

/** The unsaved course, drawn with the same parts students see. */
export function CoursePreview({ open, onOpenChange, course, chapters, capstones }: {
  open: boolean; onOpenChange: (open: boolean) => void; course: CourseForm; chapters: Chapter[]; capstones: CapstoneProjectForm[];
}) {
  const requirements = course.requirements.split("\n").map((item) => item.trim()).filter(Boolean);
  const outline = chapters.map((chapter, index) => ({
    id: `chapter-${index}`,
    title: chapter.title || `Chapter ${index + 1}`,
    order_index: index,
    total_duration: chapter.lessons.reduce((sum, lesson) => sum + (lesson.duration || 0), 0),
    lessons: chapter.lessons.map((lesson, position) => ({ ...lesson, id: `lesson-${index}-${position}`, title: lesson.title || `Lesson ${position + 1}` })),
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Preview</DialogTitle>
          <DialogDescription>This is how students see the course, with your unsaved changes.</DialogDescription>
        </DialogHeader>
        <div className="space-y-10 rounded-lg bg-background p-5 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_16rem]">
            <div>
              <h2 className="text-heading !text-[2rem]">{course.title || "Untitled course"}</h2>
              <p className="mt-3 whitespace-pre-line text-base leading-7 text-slate-green">{course.description}</p>
              <p className="mt-4 text-sm font-medium text-slate-green">
                {[course.level.charAt(0).toUpperCase() + course.level.slice(1), course.language].filter(Boolean).join(" · ")}
              </p>
            </div>
            <CourseThumb src={course.thumbnail_url} title={course.title} className="aspect-video border max-sm:order-first" />
          </div>
          <CourseCurriculum chapters={outline} onLessonClick={() => {}} welcomeVideoUrl={course.welcome_video_url || undefined} />
          {capstones.length > 0 && (
            <section>
              <h3 className="text-section-title">Capstone project</h3>
              {capstones.map((project, index) => (
                <div key={index} className="mt-3">
                  <h4 className="text-card-title">{project.title}</h4>
                  <p className="mt-1 text-sm leading-6 text-slate-green">{project.description}</p>
                </div>
              ))}
            </section>
          )}
          {requirements.length > 0 && (
            <section>
              <h3 className="text-section-title">What you need</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-foreground/90 marker:text-eucalyptus">
                {requirements.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
