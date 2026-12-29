import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import { EmptyState, Field, PageHeader, PageSkeleton, StatusPill } from "@/components/shell/page";
import { useDateLocale } from "@/features/learning/hooks";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Megaphone, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from 'react-i18next';

interface Course {
  id: string;
  title: string;
}

interface Announcement {
  id: string;
  title: string;
  message: string;
  course_id: string | null;
  course_title?: string;
  is_active: boolean;
  created_at: string;
}

export default function TeacherAnnouncements() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useDateLocale();
  const { user, profile, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [processing, setProcessing] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState<string>("all");

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate("/auth");
        return;
      }
      if (profile?.role !== "teacher") {
        navigate("/student/dashboard");
        return;
      }
      fetchData();
    }
  }, [user, profile, authLoading]);

  const fetchData = async () => {
    await Promise.all([fetchCourses(), fetchAnnouncements()]);
    setLoading(false);
  };

  const fetchCourses = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("courses")
      .select("id, title")
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false });

    if (!error) setCourses(data || []);
  };

  const fetchAnnouncements = async () => {
    if (!user) return;
    
    // Get teacher's course IDs
    const { data: teacherCourses } = await supabase
      .from("courses")
      .select("id, title")
      .eq("teacher_id", user.id);

    const courseIds = teacherCourses?.map(c => c.id) || [];
    const courseMap = new Map(teacherCourses?.map(c => [c.id, c.title]) || []);

    if (courseIds.length === 0) {
      setAnnouncements([]);
      return;
    }

    // Fetch announcements for teacher's courses
    const { data, error } = await supabase
      .from("teacher_announcements")
      .select("*")
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && data) {
      const announcementsWithCourse = data.map(a => ({
        ...a,
        course_title: a.course_id ? courseMap.get(a.course_id) || "Unknown Course" : "All Courses"
      }));
      setAnnouncements(announcementsWithCourse);
    }
  };

  const handleCreate = async () => {
    if (!title.trim() || !message.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    if (!user) return;

    setProcessing(true);
    try {
      const { error } = await supabase.from("teacher_announcements").insert({
        title: title.trim(),
        message: message.trim(),
        course_id: selectedCourseId === "all" ? null : selectedCourseId,
        teacher_id: user.id,
        is_active: true
      });

      if (error) throw error;

      toast.success("Announcement sent to students!");
      setShowCreateDialog(false);
      setTitle("");
      setMessage("");
      setSelectedCourseId("all");
      fetchAnnouncements();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error(error.message || "Failed to create announcement");
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedAnnouncement) return;
    setProcessing(true);
    try {
      const { error } = await supabase
        .from("teacher_announcements")
        .delete()
        .eq("id", selectedAnnouncement.id);

      if (error) throw error;

      toast.success("Announcement deleted");
      setShowDeleteDialog(false);
      setSelectedAnnouncement(null);
      fetchAnnouncements();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete");
    } finally {
      setProcessing(false);
    }
  };

  const toggleActive = async (announcement: Announcement) => {
    try {
      const { error } = await supabase
        .from("teacher_announcements")
        .update({ is_active: !announcement.is_active })
        .eq("id", announcement.id);

      if (error) throw error;
      toast.success(announcement.is_active ? "Announcement hidden" : "Announcement visible");
      fetchAnnouncements();
    } catch (error: any) {
      toast.error("Failed to update");
    }
  };

  if (authLoading || loading) return <AppShell role="teacher"><PageSkeleton stats={false} /></AppShell>;

  const newAnnouncement = (
    <Button onClick={() => setShowCreateDialog(true)}>
      <Plus />
      {t('teacher.announcements.newAnnouncement')}
    </Button>
  );

  return (
    <AppShell role="teacher">
      <PageHeader title={t('teacher.announcements.title')} description={t('teacher.announcements.visibleToStudents')} actions={newAnnouncement} />

      {announcements.length === 0 ? (
        <EmptyState icon={Megaphone} title={t('teacher.announcements.noAnnouncements')} description={t('teacher.announcements.createFirst')} action={newAnnouncement} />
      ) : (
        <ul className="surface divide-y">
          {announcements.map((announcement) => (
            <li key={announcement.id} className="grid gap-x-8 gap-y-4 px-5 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-card-title">{announcement.title}</h2>
                  {!announcement.is_active && <StatusPill>{t('teacher.announcements.hidden')}</StatusPill>}
                </div>
                <p className="mt-0.5 text-meta">
                  {announcement.course_title} · {format(new Date(announcement.created_at), "d MMM yyyy", { locale })}
                </p>
                <p className="mt-2.5 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-slate-green">{announcement.message}</p>
              </div>
              <div className="flex items-start gap-1">
                <Button size="sm" variant="outline" onClick={() => toggleActive(announcement)}>
                  {announcement.is_active ? t('teacher.announcements.hide') : t('teacher.announcements.show')}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-9 w-9 text-muted-foreground hover:text-destructive"
                  aria-label={t('teacher.announcements.deleteAnnouncement')}
                  onClick={() => { setSelectedAnnouncement(announcement); setShowDeleteDialog(true); }}
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('teacher.announcements.newAnnouncement')}</DialogTitle>
            <DialogDescription>{t('teacher.announcements.sendToStudents')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <Field label={t('teacher.announcements.targetCourse')} htmlFor="announcement-course">
              <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                <SelectTrigger id="announcement-course"><SelectValue placeholder={t('teacher.announcements.selectCourse')} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('teacher.announcements.allMyCourses')}</SelectItem>
                  {courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label={t('teacher.announcements.announcementTitle')} htmlFor="announcement-title">
              <Input id="announcement-title" placeholder={t('teacher.announcements.titlePlaceholder')} value={title} onChange={(event) => setTitle(event.target.value)} />
            </Field>
            <Field label={t('teacher.announcements.message')} htmlFor="announcement-message">
              <Textarea id="announcement-message" rows={5} placeholder={t('teacher.announcements.messagePlaceholder')} value={message} onChange={(event) => setMessage(event.target.value)} />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>{t('common.cancel')}</Button>
            <Button onClick={handleCreate} disabled={processing || !title.trim() || !message.trim()}>
              {processing ? t('teacher.announcements.sending') : t('teacher.announcements.sendAnnouncement')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('teacher.announcements.deleteAnnouncement')}</AlertDialogTitle>
            <AlertDialogDescription>{t('teacher.announcements.deleteConfirm')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className={buttonVariants({ variant: "destructive" })}>
              {processing ? t('teacher.announcements.deleting') : t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
