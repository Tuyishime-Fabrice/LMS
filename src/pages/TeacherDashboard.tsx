import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus, BookOpen } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { CourseCard } from "@/components/CourseCard";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { CalendarDays } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  DateTile, EmptyState, PageHeader, PageSkeleton, SectionHeader, SkeletonBlock, StatStrip,
} from "@/components/shell/page";
import { CourseCardSkeleton } from "@/components/CourseCard";
import { useDateLocale } from "@/features/learning/hooks";

const TeacherDashboard = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useDateLocale();
  const { user, profile, loading: authLoading } = useAuth();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [courses, setCourses] = useState<any[]>([]);
  const [scheduledClasses, setScheduledClasses] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate("/auth");
        return;
      }

      if (profile) {
        if (!profile.onboarding_completed) {
          toast.info("Please complete your profile setup");
          navigate("/teacher/onboarding", { replace: true });
          return;
        }

        if (profile.role === "teacher" && !profile.teacher_approved) {
          navigate("/teacher/pending-approval", { replace: true });
          return;
        }

        if (profile.role !== "teacher") {
          navigate("/student/dashboard", { replace: true });
          return;
        }

        fetchCourses();
        fetchScheduledClasses();
      }
    }
  }, [user, profile, authLoading, navigate]);

  const fetchScheduledClasses = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("scheduled_classes").select("*")
      .eq("teacher_id", user.id)
      .gte("scheduled_time", new Date().toISOString())
      .order("scheduled_time", { ascending: true });
    if (error) { console.error("Error fetching scheduled classes:", error); return; }
    const courseIds = [...new Set((data || []).map(sc => sc.course_id))];
    if (!courseIds.length) { setScheduledClasses([]); return; }
    const { data: courses, error: coursesError } = await supabase.from("courses")
      .select("id, title, teacher_id").in("id", courseIds);
    if (coursesError) { console.error("Error fetching class courses:", coursesError); return; }
    const byId = new Map((courses || []).map(course => [course.id, course]));
    setScheduledClasses((data || []).map(sc => ({ ...sc, courses: byId.get(sc.course_id) })));
  };

  const fetchCourses = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("courses")
      .select(`
        *,
        course_enrollments(count),
        course_chapters(
          id,
          course_lessons(id)
        )
      `)
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false });

    if (!error) {
      const coursesWithDetails = (data || []).map((course: any) => {
        const chapterCount = course.course_chapters?.length || 0;
        const lessonCount = (course.course_chapters || []).reduce(
          (total: number, chapter: any) => total + (chapter.course_lessons?.length || 0),
          0
        );

        return {
          ...course,
          enrolled_count: course.course_enrollments?.[0]?.count || 0,
          chapter_count: chapterCount,
          lesson_count: lessonCount,
        };
      });
      setCourses(coursesWithDetails);
    }
    setDataLoading(false);
  };

  // Stats calculations
  const totalStudents = courses.reduce((sum, c) => sum + (c.enrolled_count || 0), 0);
  const totalLessons = courses.reduce((sum, c) => sum + (c.lesson_count || 0), 0);
  const totalChapters = courses.reduce((sum, c) => sum + (c.chapter_count || 0), 0);

  if (authLoading) return <AppShell role="teacher"><PageSkeleton /></AppShell>;
  if (!user) return null;

  const firstName = profile?.full_name?.split(' ')[0];
  const createCourse = (
    <Button onClick={() => navigate("/create-course")}>
      <Plus />
      {t('courses.createCourse')}
    </Button>
  );

  return (
    <AppShell role="teacher">
      <PageHeader
        title={firstName ? `${t('teacher.dashboard.welcomeBack')}, ${firstName}` : t('teacher.dashboard.welcomeBack')}
        description={t('teacher.dashboard.happeningToday')}
        actions={createCourse}
      />

      <StatStrip
        loading={dataLoading}
        stats={[
          { label: t('nav.courses'), value: courses.length },
          { label: t('nav.students'), value: totalStudents, onClick: () => navigate("/teacher/students") },
          { label: t('teacher.dashboard.chapters'), value: totalChapters },
          { label: t('teacher.dashboard.lessons'), value: totalLessons },
        ]}
      />

      <div className="grid gap-x-8 gap-y-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="my-courses">
          <SectionHeader id="my-courses" title={t('teacher.dashboard.myCourses')} />
          {dataLoading ? (
            <div className="grid gap-5 sm:grid-cols-2">{[0, 1].map((item) => <CourseCardSkeleton key={item} />)}</div>
          ) : courses.length === 0 ? (
            <EmptyState icon={BookOpen} title={t('teacher.dashboard.noCourses')} description={t('teacher.dashboard.createFirst')} action={createCourse} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} headingLevel="h3" onEdit={() => navigate(`/create-course?edit=${course.id}`)} />
              ))}
            </div>
          )}
        </section>

        <div className="grid content-start gap-8 lg:grid-cols-2 xl:grid-cols-1">
          <section aria-labelledby="upcoming-classes">
            <SectionHeader
              id="upcoming-classes"
              title={t('teacher.dashboard.upcomingClasses')}
              action={<Link to="/teacher/schedule" className="text-sm font-semibold text-forest hover:underline">{t('teacher.dashboard.calendar')}</Link>}
            />
            <div className="surface px-5 py-4">
              {dataLoading ? (
                <div className="space-y-3"><SkeletonBlock className="h-12" /><SkeletonBlock className="h-12" /></div>
              ) : scheduledClasses.length === 0 ? (
                <EmptyState bare icon={CalendarDays} title={t('schedule.noUpcomingClasses')} className="py-6" />
              ) : (
                <ul className="divide-y">
                  {scheduledClasses.slice(0, 3).map((classItem) => {
                    const start = new Date(classItem.scheduled_time);
                    return (
                      <li key={classItem.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                        <DateTile date={start} locale={locale} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-forest">{classItem.title}</p>
                          <p className="mt-0.5 truncate text-meta">{classItem.courses?.title}</p>
                          <p className="mt-0.5 text-meta">{format(start, "EEEE, HH:mm", { locale })}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <section aria-label={t('teacher.dashboard.calendar')} className="surface self-start px-4 py-4">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              locale={locale}
              className="w-full p-0"
              modifiers={{ scheduled: scheduledClasses.map((sc) => new Date(sc.scheduled_time)) }}
              modifiersClassNames={{ scheduled: "[&:not([aria-selected])]:bg-sage/60 font-semibold text-forest" }}
            />
          </section>
        </div>
      </div>
    </AppShell>
  );
};

export default TeacherDashboard;
