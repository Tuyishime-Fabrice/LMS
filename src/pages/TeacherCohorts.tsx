import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Users, Plus, Trash2, Check } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { format } from "date-fns";
import { Megaphone } from "lucide-react";
import { JoinRequestList } from "@/components/JoinRequestList";
import { AppShell } from "@/components/shell/AppShell";
import { ConfirmDialog } from "@/components/shell/ConfirmDialog";
import {
  EmptyState, Field, PageHeader, PageSkeleton, Person, ProgressBar, StatStrip, StatusPill, TabCount,
} from "@/components/shell/page";
import { Switch } from "@/components/ui/switch";
import { useDateLocale } from "@/features/learning/hooks";

interface Course {
  id: string;
  title: string;
}

interface Cohort {
  id: string;
  name: string;
  description: string | null;
  course_id: string | null;
  teacher_id: string;
  max_students: number;
  is_active: boolean;
  created_at: string;
  price?: number | null;
  currency?: string | null;
  requires_payment?: boolean;
  instalment_enabled?: boolean;
  courses?: { title: string } | null;
  student_count?: number;
}

interface CohortStudent {
  student_id: string;
  enrolled_at: string;
  profiles: {
    full_name: string;
    email: string;
    avatar_url: string | null;
  };
  quiz_average?: number;
  assignment_count?: number;
}

interface JoinRequest {
  id: string;
  cohort_id: string;
  student_id: string;
  status: string;
  message: string | null;
  payment_track?: string | null;
  created_at: string;
  profiles: {
    full_name: string;
    email: string;
    avatar_url: string | null;
  };
}

const TeacherCohorts = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useDateLocale();
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [selectedCohort, setSelectedCohort] = useState<Cohort | null>(null);
  const [cohortStudents, setCohortStudents] = useState<CohortStudent[]>([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showStudentsDialog, setShowStudentsDialog] = useState(false);
  const [showAnnouncementDialog, setShowAnnouncementDialog] = useState(false);
  const [processing, setProcessing] = useState(false);
  
  const [newCohort, setNewCohort] = useState({
    name: "",
    description: "",
    course_id: "",
    max_students: 30,
    price: "",
    currency: "RWF",
    requires_payment: false,
    instalment_enabled: false,
  });
  
  const [announcement, setAnnouncement] = useState({
    title: "",
    message: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      // Fetch teacher's courses
      const { data: coursesData } = await supabase
        .from("courses")
        .select("id, title")
        .eq("teacher_id", user.id);
      setCourses(coursesData || []);

      // Fetch cohorts created by this teacher
      const { data: cohortsData, error: cohortsError } = await supabase
        .from("cohorts")
        .select(`
          *,
          courses (title)
        `)
        .eq("teacher_id", user.id)
        .order("created_at", { ascending: false });

      if (cohortsError) {
        console.log("Cohorts table may not exist:", cohortsError);
        setCohorts([]);
      } else {
        // Get student counts for each cohort
        const cohortsWithCounts = await Promise.all(
          (cohortsData || []).map(async (cohort) => {
            const { count } = await supabase
              .from("course_enrollments")
              .select("*", { count: "exact", head: true })
              .eq("cohort_name", cohort.name);
            return { ...cohort, student_count: count || 0 };
          })
        );
        setCohorts(cohortsWithCounts);
      }

      // Fetch pending join requests for teacher's cohorts
      const teacherCohortIds = (cohortsData || []).map(c => c.id);
      
      if (teacherCohortIds.length > 0) {
        const { data: requestsData, error: requestsError } = await supabase
          .from("cohort_join_requests")
          .select(`
            *,
            profiles:student_id (full_name, email, avatar_url)
          `)
          .eq("status", "pending")
          .in("cohort_id", teacherCohortIds);

        if (requestsError) {
          console.log("Join requests table may not exist:", requestsError);
          setJoinRequests([]);
        } else {
          setJoinRequests(requestsData || []);
        }
      } else {
        setJoinRequests([]);
      }

    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast.error(t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCohort = async () => {
    if (!newCohort.name.trim()) {
      toast.error(t("teacher.cohorts.enterName"));
      return;
    }

    setProcessing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.from("cohorts").insert({
        name: newCohort.name,
        description: newCohort.description || null,
        course_id: newCohort.course_id || null,
        teacher_id: user.id,
        max_students: newCohort.max_students,
        is_active: true,
        price: newCohort.requires_payment && newCohort.price ? Number(newCohort.price) : null,
        currency: newCohort.currency || "RWF",
        requires_payment: newCohort.requires_payment,
        instalment_enabled: newCohort.instalment_enabled,
      });

      if (error) throw error;

      toast.success(t("teacher.cohorts.created"));
      setShowCreateDialog(false);
      setNewCohort({
        name: "",
        description: "",
        course_id: "",
        max_students: 30,
        price: "",
        currency: "RWF",
        requires_payment: false,
        instalment_enabled: false,
      });
      fetchData();
    } catch (error: any) {
      console.error("Error creating cohort:", error);
      toast.error(t("teacher.cohorts.failedToCreate"));
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteCohort = async (cohortId: string) => {
    try {
      const { error } = await supabase
        .from("cohorts")
        .delete()
        .eq("id", cohortId);

      if (error) throw error;

      toast.success(t("teacher.cohorts.deleted"));
      fetchData();
    } catch (error: any) {
      console.error("Error deleting cohort:", error);
      toast.error(t("teacher.cohorts.failedToDelete"));
    }
  };

  const handleViewStudents = async (cohort: Cohort) => {
    setSelectedCohort(cohort);
    setShowStudentsDialog(true);
    setCohortStudents([]); // Reset while loading

    try {
      // Primary method: Get students by cohort_name matching this cohort's name
      const { data: cohortStudentsData, error: cohortError } = await supabase
        .from("course_enrollments")
        .select(`
          student_id,
          enrolled_at,
          cohort_name,
          profiles:student_id (full_name, email, avatar_url)
        `)
        .eq("cohort_name", cohort.name);

      if (cohortError) {
        console.error("Error fetching cohort students:", cohortError);
      }

      // If we found students with this cohort_name, use them
      if (cohortStudentsData && cohortStudentsData.length > 0) {
        setCohortStudents(cohortStudentsData);
        return;
      }

      // Fallback: If cohort has a linked course and no students with cohort_name,
      // show all students enrolled in that course
      if (cohort.course_id) {
        const { data: courseStudents, error: courseError } = await supabase
          .from("course_enrollments")
          .select(`
            student_id,
            enrolled_at,
            cohort_name,
            profiles:student_id (full_name, email, avatar_url)
          `)
          .eq("course_id", cohort.course_id);

        if (courseError) {
          console.error("Error fetching course students:", courseError);
        }

        setCohortStudents(courseStudents || []);
      } else {
        // No linked course and no students with cohort_name
        setCohortStudents([]);
      }
    } catch (error) {
      console.error("Error fetching students:", error);
      setCohortStudents([]);
    }
  };

  const handleApproveRequest = async (request: JoinRequest) => {
    setProcessing(true);
    try {
      const cohort = cohorts.find(c => c.id === request.cohort_id);
      if (!cohort) {
        toast.error(t("common.error"));
        return;
      }

      // Cohort must have a linked course to enroll students
      if (!cohort.course_id) {
        toast.error(t("teacher.cohorts.noCourseLinked"));
        // Still approve the request but warn the teacher
        await supabase
          .from("cohort_join_requests")
          .update({ status: "approved" })
          .eq("id", request.id);
        fetchData();
        return;
      }

      // Paid cohort: require successful course payment linked to this cohort
      if (cohort.requires_payment && request.payment_track === "full" && cohort.course_id) {
        const { data: paid } = await supabase
          .from("payments")
          .select("id, amount")
          .eq("student_id", request.student_id)
          .eq("course_id", cohort.course_id)
          .eq("cohort_id", cohort.id)
          .eq("status", "success")
          .maybeSingle();

        if (!paid) {
          toast.error("Student has not completed cohort payment yet.");
          return;
        }

        if (cohort.price != null && Number(paid.amount) < Number(cohort.price)) {
          toast.error("Payment amount does not match cohort fee.");
          return;
        }
      } else if (cohort.requires_payment && request.payment_track === "instalment" && cohort.course_id) {
        const { data: enrol } = await supabase
          .from("student_instalment_enrollments")
          .select("id")
          .eq("student_id", request.student_id)
          .eq("course_id", cohort.course_id)
          .eq("cohort_id", cohort.id)
          .eq("status", "active")
          .maybeSingle();

        if (!enrol) {
          toast.error("Student has not started the cohort instalment plan.");
          return;
        }
      }

      // Check if student is already enrolled in this course
      const { data: existing } = await supabase
        .from("course_enrollments")
        .select("id")
        .eq("student_id", request.student_id)
        .eq("course_id", cohort.course_id)
        .maybeSingle();

      if (existing) {
        // Update existing enrollment with cohort_name
        const { error: updateError } = await supabase
          .from("course_enrollments")
          .update({ cohort_name: cohort.name })
          .eq("id", existing.id);
        
        if (updateError) {
          console.error("Error updating enrollment:", updateError);
          throw updateError;
        }
      } else {
        // Create new enrollment with cohort_name
        const { error: insertError } = await supabase
          .from("course_enrollments")
          .insert({
            student_id: request.student_id,
            course_id: cohort.course_id,
            cohort_name: cohort.name,
          });
        
        if (insertError) {
          console.error("Error creating enrollment:", insertError);
          throw insertError;
        }
      }

      // Update request status to approved
      const { error: statusError } = await supabase
        .from("cohort_join_requests")
        .update({ status: "approved" })
        .eq("id", request.id);

      if (statusError) {
        console.error("Error updating request status:", statusError);
        throw statusError;
      }

      toast.success(t("teacher.cohorts.requestApproved"));
      fetchData();
    } catch (error: any) {
      console.error("Error approving request:", error);
      toast.error(t("common.error"));
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    setProcessing(true);
    try {
      await supabase
        .from("cohort_join_requests")
        .update({ status: "rejected" })
        .eq("id", requestId);

      toast.success(t("teacher.cohorts.requestRejected"));
      fetchData();
    } catch (error: any) {
      console.error("Error rejecting request:", error);
      toast.error(t("common.error"));
    } finally {
      setProcessing(false);
    }
  };

  const handleSendAnnouncement = async () => {
    if (!selectedCohort || !announcement.title.trim() || !announcement.message.trim()) {
      toast.error(t("teacher.announcements.fillAllFields"));
      return;
    }

    setProcessing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Create announcement using teacher_announcements table
      // Include cohort name in title for identification
      const { error } = await supabase.from("teacher_announcements").insert({
        teacher_id: user.id,
        course_id: selectedCohort.course_id || null,
        title: `[${selectedCohort.name}] ${announcement.title}`,
        message: announcement.message,
        is_active: true,
      });

      if (error) throw error;

      toast.success(t("teacher.cohorts.announcementSent"));
      setShowAnnouncementDialog(false);
      setAnnouncement({ title: "", message: "" });
    } catch (error: any) {
      console.error("Error sending announcement:", error);
      toast.error(t("teacher.announcements.failedToCreate"));
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <AppShell role="teacher"><PageSkeleton /></AppShell>;

  const updateCohort = (values: Partial<typeof newCohort>) => setNewCohort({ ...newCohort, ...values });
  const createCohort = (
    <Button onClick={() => setShowCreateDialog(true)}>
      <Plus />
      {t("teacher.cohorts.createCohort")}
    </Button>
  );

  return (
    <AppShell role="teacher">
      <PageHeader title={t("teacher.cohorts.cohorts", "Cohorts")} description={t("teacher.cohorts.subtitle")} actions={createCohort} />

      <StatStrip stats={[
        { label: t("teacher.cohorts.totalCohorts"), value: cohorts.length },
        { label: t("teacher.cohorts.totalStudents"), value: cohorts.reduce((sum, cohort) => sum + (cohort.student_count || 0), 0) },
        { label: t("teacher.cohorts.pendingRequests"), value: joinRequests.length, tone: joinRequests.length > 0 ? "attention" : "default" },
      ]} />

      <Tabs defaultValue="cohorts">
        <TabsList variant="line">
          <TabsTrigger value="cohorts">{t("teacher.cohorts.myCohorts")} <TabCount>{cohorts.length}</TabCount></TabsTrigger>
          <TabsTrigger value="requests">{t("teacher.cohorts.joinRequests")} <TabCount>{joinRequests.length}</TabCount></TabsTrigger>
        </TabsList>

        <TabsContent value="cohorts" className="mt-6">
          {cohorts.length === 0 ? (
            <EmptyState icon={Users} title={t("teacher.cohorts.noCohorts")} description={t("teacher.cohorts.createFirst")} action={createCohort} />
          ) : (
            <ul className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {cohorts.map((cohort) => {
                const count = cohort.student_count || 0;
                return (
                  <li key={cohort.id} className="surface flex flex-col p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-card-title">{cohort.name}</h2>
                        <p className="mt-0.5 truncate text-meta">{cohort.courses?.title || t("teacher.cohorts.noCourse")}</p>
                      </div>
                      <StatusPill tone={cohort.is_active ? "green" : "neutral"}>
                        {cohort.is_active ? t("teacher.cohorts.active") : t("teacher.cohorts.inactive")}
                      </StatusPill>
                    </div>
                    {cohort.description && <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-green">{cohort.description}</p>}
                    <div className="mt-auto pt-5">
                      <div className="mb-2 flex items-baseline justify-between text-sm">
                        <span className="text-muted-foreground">{t("teacher.cohorts.students")}</span>
                        <span className="tabular font-semibold text-forest">{count} / {cohort.max_students}</span>
                      </div>
                      <ProgressBar size="sm" value={cohort.max_students ? Math.min(100, (count / cohort.max_students) * 100) : 0} label={t("teacher.cohorts.students")} />
                      <p className="mt-3 text-meta">
                        {format(new Date(cohort.created_at), "d MMM yyyy", { locale })}
                        {cohort.requires_payment && cohort.price != null && ` · ${cohort.currency || "RWF"} ${Number(cohort.price).toLocaleString()}`}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-1 border-t pt-4">
                      <Button size="sm" variant="outline" onClick={() => handleViewStudents(cohort)}>{t("teacher.cohorts.viewStudents")}</Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="ml-auto h-9 w-9"
                        aria-label={t("teacher.cohorts.sendAnnouncement")}
                        title={t("teacher.cohorts.sendAnnouncement")}
                        onClick={() => { setSelectedCohort(cohort); setShowAnnouncementDialog(true); }}
                      >
                        <Megaphone />
                      </Button>
                      <ConfirmDialog
                        title={t("teacher.cohorts.deleteConfirm")}
                        description={cohort.name}
                        confirmLabel={t("common.delete")}
                        onConfirm={() => handleDeleteCohort(cohort.id)}
                      >
                        <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-destructive" aria-label={`${t("common.delete")}: ${cohort.name}`}>
                          <Trash2 />
                        </Button>
                      </ConfirmDialog>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="requests" className="mt-6">
          {joinRequests.length === 0 ? (
            <EmptyState icon={Check} title={t("teacher.cohorts.noRequests")} description={t("teacher.cohorts.allCaughtUp")} />
          ) : (
            <JoinRequestList
              busy={processing}
              requests={joinRequests.map((request) => ({
                id: request.id,
                name: request.profiles.full_name,
                email: request.profiles.email,
                avatar: request.profiles.avatar_url,
                cohort: cohorts.find((cohort) => cohort.id === request.cohort_id)?.name,
                note: [request.payment_track, format(new Date(request.created_at), "d MMM yyyy", { locale })].filter(Boolean).join(" · "),
                message: request.message,
                onApprove: () => handleApproveRequest(request),
                onReject: () => handleRejectRequest(request.id),
              }))}
            />
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("teacher.cohorts.createCohort")}</DialogTitle>
            <DialogDescription>{t("teacher.cohorts.createDescription")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <Field label={t("teacher.cohorts.cohortName")} htmlFor="cohort-name" required>
              <Input id="cohort-name" placeholder={t("teacher.cohorts.namePlaceholder")} value={newCohort.name} onChange={(event) => updateCohort({ name: event.target.value })} />
            </Field>
            <Field label={t("teacher.cohorts.description")} htmlFor="cohort-description">
              <Textarea id="cohort-description" rows={3} placeholder={t("teacher.cohorts.descriptionPlaceholder")} value={newCohort.description} onChange={(event) => updateCohort({ description: event.target.value })} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_9rem]">
              <Field label={t("teacher.cohorts.linkedCourse")} htmlFor="cohort-course">
                <Select value={newCohort.course_id || "none"} onValueChange={(value) => updateCohort({ course_id: value === "none" ? "" : value })}>
                  <SelectTrigger id="cohort-course"><SelectValue placeholder={t("teacher.cohorts.selectCourse")} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t("teacher.cohorts.noCourse")}</SelectItem>
                    {courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={t("teacher.cohorts.maxStudents")} htmlFor="cohort-max">
                <Input id="cohort-max" type="number" min={1} max={100} value={newCohort.max_students} onChange={(event) => updateCohort({ max_students: parseInt(event.target.value) || 30 })} />
              </Field>
            </div>
            <div className="rounded-lg border">
              <label className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 text-sm font-medium text-forest">
                Requires payment
                <Switch checked={newCohort.requires_payment} onCheckedChange={(checked) => updateCohort({ requires_payment: checked })} />
              </label>
              {newCohort.requires_payment && (
                <>
                  <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3 border-t px-4 py-3">
                    <Input type="number" placeholder="Price" aria-label="Price" value={newCohort.price} onChange={(event) => updateCohort({ price: event.target.value })} />
                    <Select value={newCohort.currency} onValueChange={(value) => updateCohort({ currency: value })}>
                      <SelectTrigger aria-label="Currency"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="RWF">RWF</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <label className="flex cursor-pointer items-center justify-between gap-4 border-t px-4 py-3 text-sm font-medium text-forest">
                    Allow payment in instalments
                    <Switch checked={newCohort.instalment_enabled} onCheckedChange={(checked) => updateCohort({ instalment_enabled: checked })} />
                  </label>
                </>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>{t("common.cancel")}</Button>
            <Button onClick={handleCreateCohort} disabled={processing}>{processing ? t("common.loading") : t("teacher.cohorts.createCohort")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showStudentsDialog} onOpenChange={setShowStudentsDialog}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{selectedCohort?.name}</DialogTitle>
            <DialogDescription>{cohortStudents.length} {t("teacher.cohorts.studentsEnrolled")}</DialogDescription>
          </DialogHeader>
          {cohortStudents.length === 0 ? (
            <EmptyState bare icon={Users} title={t("teacher.cohorts.noStudentsYet")} className="py-8" />
          ) : (
            <ul className="divide-y rounded-lg border">
              {cohortStudents.map((student) => (
                <li key={student.student_id} className="flex items-center justify-between gap-4 px-4 py-3">
                  <Person name={student.profiles.full_name} detail={student.profiles.email} src={student.profiles.avatar_url} />
                  <span className="tabular shrink-0 text-meta">{format(new Date(student.enrolled_at), "d MMM yyyy", { locale })}</span>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showAnnouncementDialog} onOpenChange={setShowAnnouncementDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("teacher.cohorts.sendAnnouncement")}</DialogTitle>
            <DialogDescription>{t("teacher.cohorts.announcementTo")} {selectedCohort?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <Field label={t("teacher.announcements.announcementTitle")} htmlFor="cohort-announcement-title" required>
              <Input id="cohort-announcement-title" placeholder={t("teacher.announcements.titlePlaceholder")} value={announcement.title} onChange={(event) => setAnnouncement({ ...announcement, title: event.target.value })} />
            </Field>
            <Field label={t("teacher.announcements.message")} htmlFor="cohort-announcement-message" required>
              <Textarea id="cohort-announcement-message" rows={4} placeholder={t("teacher.announcements.messagePlaceholder")} value={announcement.message} onChange={(event) => setAnnouncement({ ...announcement, message: event.target.value })} />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAnnouncementDialog(false)}>{t("common.cancel")}</Button>
            <Button onClick={handleSendAnnouncement} disabled={processing}>{processing ? t("common.sending") : t("teacher.cohorts.sendAnnouncement")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default TeacherCohorts;
