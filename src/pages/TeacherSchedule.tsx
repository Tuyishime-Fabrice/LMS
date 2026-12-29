import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Video, Plus, ExternalLink, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import { ConfirmDialog } from "@/components/shell/ConfirmDialog";
import { DateTile, EmptyState, Field, PageHeader, PageSkeleton, SectionHeader } from "@/components/shell/page";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDateLocale } from "@/features/learning/hooks";

const TeacherSchedule = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useDateLocale();
  const { user, profile, loading } = useAuth();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [courses, setCourses] = useState<any[]>([]);
  const [scheduledClasses, setScheduledClasses] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    course_id: "",
    title: "",
    description: "",
    scheduled_time: "",
    meet_link: "",
  });

  useEffect(() => {
    if (!loading) {
      if (!user) {
        navigate("/auth");
        return;
      }
      if (profile && profile.role !== "teacher") {
        navigate("/student/dashboard");
        return;
      }
      fetchCourses();
      fetchScheduledClasses();
    }
  }, [user, profile, loading, navigate]);

  const fetchCourses = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching courses:", error);
    } else {
      setCourses(data || []);
    }
  };

  const fetchScheduledClasses = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("scheduled_classes")
      .select("*")
      .eq("teacher_id", user.id)
      .gte("scheduled_time", new Date().toISOString())
      .order("scheduled_time", { ascending: true });

    if (error) {
      console.error("Error fetching scheduled classes:", error);
      return;
    }

    // scheduled_classes has no foreign key to courses, so course titles are read separately.
    const courseIds = [...new Set((data || []).map((item) => item.course_id))];
    const { data: classCourses } = courseIds.length
      ? await supabase.from("courses").select("id, title").in("id", courseIds)
      : { data: [] };
    const byId = new Map((classCourses || []).map((course) => [course.id, course]));
    setScheduledClasses((data || []).map((item) => ({ ...item, courses: byId.get(item.course_id) })));
  };

  const handleScheduleClass = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || !scheduleForm.course_id || !scheduleForm.title || !scheduleForm.scheduled_time || !scheduleForm.meet_link) {
      toast.error(t('teacher.schedule.fillRequiredFields'));
      return;
    }

    const { error } = await supabase
      .from("scheduled_classes")
      .insert({
        course_id: scheduleForm.course_id,
        teacher_id: user.id,
        title: scheduleForm.title,
        description: scheduleForm.description,
        scheduled_time: scheduleForm.scheduled_time,
        meet_link: scheduleForm.meet_link,
      });

    if (error) {
      toast.error(t('teacher.schedule.failedToSchedule'));
      console.error(error);
    } else {
      toast.success(t('teacher.schedule.classScheduled'));
      setScheduleForm({
        course_id: "",
        title: "",
        description: "",
        scheduled_time: "",
        meet_link: "",
      });
      setShowForm(false);
      fetchScheduledClasses();
    }
  };

  const handleDeleteClass = async (classId: string) => {
    const { error } = await supabase
      .from("scheduled_classes")
      .delete()
      .eq("id", classId);

    if (error) {
      toast.error(t('teacher.schedule.failedToDelete'));
    } else {
      toast.success(t('teacher.schedule.classDeleted'));
      fetchScheduledClasses();
    }
  };

  if (loading || !profile) return <AppShell role="teacher"><PageSkeleton /></AppShell>;
  if (!user) return null;

  const weekFromNow = new Date();
  weekFromNow.setDate(weekFromNow.getDate() + 7);
  const thisWeek = scheduledClasses.filter((item) => new Date(item.scheduled_time) <= weekFromNow).length;
  const update = (values: Partial<typeof scheduleForm>) => setScheduleForm({ ...scheduleForm, ...values });
  const newClass = (
    <Button onClick={() => setShowForm(true)}>
      <Plus />
      {t('teacher.schedule.scheduleClass')}
    </Button>
  );

  return (
    <AppShell role="teacher">
      <PageHeader title={t('teacher.schedule.classSchedule')} description={t('teacher.schedule.manageClasses')} actions={newClass} />

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="upcoming-classes">
          <SectionHeader
            id="upcoming-classes"
            title={t('teacher.schedule.upcomingClasses')}
            action={scheduledClasses.length > 0 && (
              <p className="tabular text-sm text-muted-foreground">{scheduledClasses.length} · {t('teacher.schedule.thisWeek')}: {thisWeek}</p>
            )}
          />
          {scheduledClasses.length === 0 ? (
            <EmptyState icon={Video} title={t('teacher.schedule.noClassesScheduled')} description={t('teacher.schedule.startScheduling')} action={newClass} />
          ) : (
            <ul className="surface divide-y">
              {scheduledClasses.map((classItem) => {
                const start = new Date(classItem.scheduled_time);
                return (
                  <li key={classItem.id} className="flex gap-4 px-5 py-5">
                    <DateTile date={start} locale={locale} />
                    <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
                      <div className="min-w-0">
                        <h3 className="text-card-title">{classItem.title}</h3>
                        <p className="mt-0.5 text-meta">{format(start, "EEEE, HH:mm", { locale })} · {classItem.courses?.title}</p>
                        {classItem.description && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-green">{classItem.description}</p>}
                      </div>
                      <div className="flex items-start gap-1">
                        <Button size="sm" variant="outline" onClick={() => window.open(classItem.meet_link, '_blank')}>
                          {t('schedule.join')}
                          <ExternalLink />
                        </Button>
                        <ConfirmDialog
                          title={t('schedule.deleteClass')}
                          description={classItem.title}
                          confirmLabel={t('common.delete')}
                          onConfirm={() => handleDeleteClass(classItem.id)}
                        >
                          <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-destructive" aria-label={t('schedule.deleteClass')}>
                            <Trash2 />
                          </Button>
                        </ConfirmDialog>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-label={t('schedule.calendar')} className="surface self-start px-4 py-4">
          <Calendar
            mode="single"
            selected={date}
            onSelect={setDate}
            locale={locale}
            className="w-full p-0"
            modifiers={{ scheduled: scheduledClasses.map((item) => new Date(item.scheduled_time)) }}
            modifiersClassNames={{ scheduled: "[&:not([aria-selected])]:bg-sage/60 font-semibold text-forest" }}
          />
        </section>
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t('teacher.schedule.scheduleOnlineClass')}</DialogTitle>
            <DialogDescription>{t('teacher.schedule.createLiveSession')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleScheduleClass} className="space-y-5">
            <Field label={t('teacher.schedule.selectCourse')} htmlFor="course" required>
              <Select value={scheduleForm.course_id} onValueChange={(value) => update({ course_id: value })}>
                <SelectTrigger id="course"><SelectValue placeholder={t('teacher.schedule.chooseCourse')} /></SelectTrigger>
                <SelectContent>
                  {courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label={t('teacher.schedule.classTitle')} htmlFor="title" required>
              <Input id="title" required value={scheduleForm.title} placeholder={t('teacher.schedule.classTitlePlaceholder')} onChange={(event) => update({ title: event.target.value })} />
            </Field>
            <Field label={t('teacher.schedule.description')} htmlFor="description">
              <Textarea id="description" rows={3} value={scheduleForm.description} placeholder={t('teacher.schedule.descriptionPlaceholder')} onChange={(event) => update({ description: event.target.value })} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t('teacher.schedule.dateTime')} htmlFor="scheduled_time" required>
                <Input id="scheduled_time" type="datetime-local" required value={scheduleForm.scheduled_time} onChange={(event) => update({ scheduled_time: event.target.value })} />
              </Field>
              <Field label={t('teacher.schedule.meetLink')} htmlFor="meet_link" required>
                <Input id="meet_link" type="url" required value={scheduleForm.meet_link} placeholder="https://meet.google.com/…" onChange={(event) => update({ meet_link: event.target.value })} />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>{t('common.cancel')}</Button>
              <Button type="submit">{t('teacher.schedule.scheduleClass')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default TeacherSchedule;
