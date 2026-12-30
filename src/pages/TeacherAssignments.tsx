import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { FileText, CheckCircle2, Eye, Download, ExternalLink, Paperclip } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { isViewableSubmissionFile } from "@/lib/submissionFiles";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import {
  EmptyState, Field, PageHeader, PageSkeleton, Person, StatStrip, StatusPill, TabCount,
} from "@/components/shell/page";
import { useDateLocale } from "@/features/learning/hooks";

interface Course {
  id: string;
  title: string;
}

interface CapstoneProject {
  id: string;
  course_id: string;
  title: string;
  description: string;
  due_date: string | null;
  courses: {
    title: string;
  };
}

interface Submission {
  id: string;
  student_id: string;
  submitted_at: string;
  grade: number | null;
  feedback: string | null;
  project_links: string[];
  description: string;
  file_url?: string | null;
  profiles: {
    full_name: string;
    email: string;
    avatar_url: string | null;
  };
}

interface EnrolledStudent {
  student_id: string;
  profiles: {
    full_name: string;
    email: string;
    avatar_url: string | null;
  };
}

const TeacherAssignments = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useDateLocale();
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [capstoneProject, setCapstoneProject] = useState<CapstoneProject | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [enrolledStudents, setEnrolledStudents] = useState<EnrolledStudent[]>([]);
  const [editGrades, setEditGrades] = useState<Record<string, string>>({});
  const [editFeedback, setEditFeedback] = useState<Record<string, string>>({});
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [viewingSubmission, setViewingSubmission] = useState<Submission | null>(null);

  useEffect(() => {
    fetchTeacherCourses();
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      fetchCapstoneProject();
      fetchEnrolledStudents();
    }
  }, [selectedCourseId]);

  useEffect(() => {
    if (selectedCourseId) {
      fetchSubmissions();
    }
  }, [selectedCourseId, capstoneProject]);

  const fetchTeacherCourses = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data, error } = await supabase
        .from("courses")
        .select("id, title")
        .eq("teacher_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setCourses(data || []);
      if (data && data.length > 0) {
        setSelectedCourseId(data[0].id);
      }
    } catch (error: any) {
      toast.error(t('teacher.assignments.failedToLoad'));
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCapstoneProject = async () => {
    try {
      const { data, error } = await supabase
        .from("capstone_projects")
        .select(`
          *,
          courses (
            title
          )
        `)
        .eq("course_id", selectedCourseId)
        .single();

      if (error && error.code !== "PGRST116") {
        throw error;
      }

      setCapstoneProject(data || null);
    } catch (error: any) {
      console.error("Error fetching capstone project:", error);
    }
  };

  const fetchSubmissions = async () => {
    try {
      // Fetch submissions for BOTH regular assignments AND capstone projects
      
      // 1. Get regular assignment lesson IDs from course_lessons
      const { data: courseLessons } = await supabase
        .from("course_lessons")
        .select(`
          id,
          course_chapters!inner (
            course_id
          )
        `)
        .eq("content_type", "assignment")
        .eq("course_chapters.course_id", selectedCourseId);

      const lessonIds = courseLessons?.map(l => l.id) || [];

      // 2. Get capstone project IDs
      const { data: capstoneProjects } = await supabase
        .from("capstone_projects")
        .select("id")
        .eq("course_id", selectedCourseId);

      const capstoneIds = capstoneProjects?.map(c => c.id) || [];

      // 3. Fetch assignment submissions (from assignment_submissions table)
      let assignmentSubmissions: any[] = [];
      if (lessonIds.length > 0) {
        const { data: assignmentData, error: assignmentError } = await supabase
          .from("assignment_submissions")
          .select(`
            *,
            profiles:student_id (
              full_name,
              email,
              avatar_url
            )
          `)
          .in("lesson_id", lessonIds)
          .order("submitted_at", { ascending: false });
        
        if (assignmentError) {
          console.error("Error fetching assignment submissions:", assignmentError);
        }
        assignmentSubmissions = assignmentData || [];
      }

      // 4. Fetch capstone submissions (from capstone_submissions table)
      let capstoneSubmissions: any[] = [];
      if (capstoneIds.length > 0) {
        const { data: capstoneData, error: capstoneError } = await supabase
          .from("capstone_submissions")
          .select(`
            *,
            profiles:student_id (
              full_name,
              email,
              avatar_url
            )
          `)
          .in("capstone_project_id", capstoneIds)
          .order("submitted_at", { ascending: false });
        
        if (capstoneError) {
          console.error("Error fetching capstone submissions:", capstoneError);
        }
        capstoneSubmissions = capstoneData || [];
      }

      // 5. Combine both types of submissions
      const allSubmissions = [...assignmentSubmissions, ...capstoneSubmissions].sort((a, b) => {
        return new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime();
      });

      
      setSubmissions(allSubmissions);
    } catch (error: any) {
      toast.error(t('teacher.assignments.failedToLoadSubmissions'));
      console.error(error);
    }
  };

  const fetchEnrolledStudents = async () => {
    try {
      const { data, error } = await supabase
        .from("course_enrollments")
        .select(`
          student_id,
          profiles (
            full_name,
            email,
            avatar_url
          )
        `)
        .eq("course_id", selectedCourseId);

      if (error) throw error;

      setEnrolledStudents(data || []);
    } catch (error: any) {
      toast.error(t('teacher.assignments.failedToLoadStudents'));
      console.error(error);
    }
  };

  const getStudentsWhoHaventSubmitted = () => {
    const submittedStudentIds = submissions.map(s => s.student_id);
    return enrolledStudents.filter(
      student => !submittedStudentIds.includes(student.student_id)
    );
  };

  const handleViewSubmission = (submissionId: string) => {
    const s = submissions.find((x) => x.id === submissionId);
    if (!s) return;
    setViewingSubmission(s);
    setShowViewDialog(true);
  };

  const handleOpenLink = (link: string) => {
    if (link.startsWith('http')) {
      window.open(link, "_blank");
    } else if (isViewableSubmissionFile(link)) {
      openInGoogleViewer(link);
    } else {
      handleDownloadFile(link);
    }
  };

  const resolveSubmissionFileUrl = async (fileUrl: string, download = false) => {
    if (/^https?:\/\//i.test(fileUrl)) {
      return fileUrl;
    }

    const cleaned = fileUrl.replace(/^\/+/, "").replace(/^lesson-files\//, "");
    const { data, error } = await supabase.storage
      .from("lesson-files")
      .createSignedUrl(cleaned, 3600, download ? { download: true } : undefined);

    if (error) throw error;
    return data?.signedUrl || fileUrl;
  };

  const handleDownloadFile = async (fileUrl: string) => {
    try {
      const url = await resolveSubmissionFileUrl(fileUrl, true);
      window.open(url, "_blank");
    } catch (e) {
      console.error("Failed to download file", e);
      toast.error("Failed to download file");
    }
  };

  const openInGoogleViewer = async (link: string) => {
    try {
      const url = await resolveSubmissionFileUrl(link);
      const viewer = `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(url)}`;
      window.open(viewer, "_blank");
    } catch (e) {
      console.error("Failed to open viewer", e);
      toast.error("Failed to open document");
    }
  };

  const handleInlineGradeChange = (submissionId: string, value: string) => {
    setEditGrades((prev) => ({ ...prev, [submissionId]: value }));
  };

  const handleFeedbackChange = (submissionId: string, value: string) => {
    setEditFeedback((prev) => ({ ...prev, [submissionId]: value }));
  };

  const handleSaveInlineGrade = async (submissionId: string) => {
    const raw = editGrades[submissionId];
    const feedbackText = editFeedback[submissionId];
    const grade = raw ? parseInt(raw, 10) : undefined;
    
    if (grade !== undefined && (isNaN(grade) || grade < 0 || grade > 100)) {
      toast.error(t('teacher.assignments.enterValidGrade'));
      return;
    }

    if (grade === undefined && !feedbackText?.trim()) {
      toast.error("Please enter a grade or feedback");
      return;
    }

    try {
      // Find the submission to determine which table to update
      const submission = submissions.find(s => s.id === submissionId);
      if (!submission) {
        toast.error("Submission not found");
        return;
      }

      // Determine table based on which ID field exists
      const isAssignment = 'lesson_id' in submission;
      const tableName = isAssignment ? "assignment_submissions" : "capstone_submissions";

      const updatePayload: any = { graded_at: new Date().toISOString() };
      if (grade !== undefined) updatePayload.grade = grade;
      if (feedbackText?.trim()) updatePayload.feedback = feedbackText.trim();

      const { error } = await supabase
        .from(tableName)
        .update(updatePayload)
        .eq("id", submissionId);
      
      if (error) throw error;
      
      setSubmissions((prev) => prev.map((s) => {
        if (s.id !== submissionId) return s;
        return {
          ...s,
          ...(grade !== undefined ? { grade } : {}),
          ...(feedbackText?.trim() ? { feedback: feedbackText.trim() } : {}),
        };
      }));
      toast.success("Grade & feedback saved!");
    } catch (e) {
      console.error(e);
      toast.error(t('teacher.grades.failedToSave'));
    }
  };

  if (loading) return <AppShell role="teacher"><PageSkeleton /></AppShell>;

  const studentsWhoHaventSubmitted = getStudentsWhoHaventSubmitted();
  const submittedCount = submissions.length;
  const totalStudents = enrolledStudents.length;
  const gradedCount = submissions.filter((submission) => submission.grade !== null).length;
  const isCapstone = (submission: Submission) => 'capstone_project_id' in submission;
  const submittedOn = (date: string) => format(new Date(date), "d MMM yyyy, HH:mm", { locale });

  return (
    <AppShell role="teacher">
      <PageHeader
        title={t('assignments.assignments')}
        description={t('teacher.assignments.trackSubmissions')}
        actions={courses.length > 0 && (
          <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
            <SelectTrigger className="w-full sm:w-80" aria-label={t('teacher.assignments.selectCourse')}>
              <SelectValue placeholder={t('teacher.assignments.selectCourse')} />
            </SelectTrigger>
            <SelectContent>
              {courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      />

      {courses.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t('teacher.assignments.noCoursesFound')}
          action={<Button onClick={() => navigate("/create-course")}>{t('teacher.assignments.createFirstCourse')}</Button>}
        />
      ) : selectedCourseId && (
        <>
          <StatStrip stats={[
            { label: t('teacher.assignments.totalStudents'), value: totalStudents },
            {
              label: t('teacher.assignments.submitted'),
              value: submittedCount,
              hint: `${totalStudents > 0 ? Math.round((submittedCount / totalStudents) * 100) : 0}% ${t('teacher.assignments.completion')}`,
            },
            { label: t('teacher.assignments.graded'), value: gradedCount },
            {
              label: t('teacher.assignments.notGraded'),
              value: submittedCount - gradedCount,
              tone: submittedCount > gradedCount ? "attention" : "default",
            },
          ]} />

          <Tabs defaultValue="submitted">
            <div className="flex flex-col gap-4 border-b sm:flex-row sm:items-end sm:justify-between">
              <TabsList variant="line" className="border-b-0">
                <TabsTrigger value="submitted">{t('teacher.assignments.submitted')} <TabCount>{submittedCount}</TabCount></TabsTrigger>
                <TabsTrigger value="not-submitted">{t('teacher.assignments.notSubmitted')} <TabCount>{studentsWhoHaventSubmitted.length}</TabCount></TabsTrigger>
              </TabsList>
              <div className="flex items-center gap-4 pb-2.5 max-sm:order-first">
                {capstoneProject && (
                  <p className="min-w-0 text-sm text-muted-foreground">
                    <span className="font-medium text-forest">{capstoneProject.title}</span>
                    {capstoneProject.due_date && <span className="whitespace-nowrap"> · {t('studentAssignments.due')} {format(new Date(capstoneProject.due_date), "d MMM yyyy", { locale })}</span>}
                  </p>
                )}
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => navigate(`/create-course?edit=${selectedCourseId}`)}>
                  {capstoneProject ? t('teacher.assignments.editAssignment') : t('teacher.assignments.manageCourse')}
                </Button>
              </div>
            </div>

            <TabsContent value="submitted" className="mt-6">
              {submissions.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title={t('teacher.assignments.noSubmissions')}
                  description={capstoneProject ? undefined : t('teacher.assignments.studentsWillSee')}
                />
              ) : (
                <ul className="space-y-4">
                  {submissions.map((submission) => {
                    const hasFiles = submission.project_links?.length > 0 || !!submission.file_url;
                    return (
                      <li key={submission.id} className="surface grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
                        <div className="min-w-0 p-5 sm:p-6">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <Person size="md" name={submission.profiles.full_name} detail={submission.profiles.email} src={submission.profiles.avatar_url} />
                            {submission.grade !== null
                              ? <StatusPill tone="green">{t('teacher.assignments.graded')}: {submission.grade}/100</StatusPill>
                              : <StatusPill tone="amber">{t('teacher.assignments.notGraded')}</StatusPill>}
                          </div>
                          <p className="mt-4 text-meta">
                            {isCapstone(submission) ? t('studentAssignments.capstone') : t('studentAssignments.assignment')} · {t('teacher.assignments.submittedTime')} {submittedOn(submission.submitted_at)}
                          </p>
                          {submission.description && <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-slate-green">{submission.description}</p>}
                          {(hasFiles || submission.description) && (
                            <Button size="sm" variant="outline" className="mt-4" onClick={() => handleViewSubmission(submission.id)}>
                              <Eye />
                              {t('assignments.viewSubmission')}
                            </Button>
                          )}
                        </div>
                        <form
                          className="space-y-4 border-t bg-ivory/50 p-5 sm:p-6 lg:rounded-r-xl lg:border-l lg:border-t-0"
                          onSubmit={(event) => { event.preventDefault(); handleSaveInlineGrade(submission.id); }}
                        >
                          <Field label={t('teacher.assignments.marks')} htmlFor={`grade-${submission.id}`}>
                            <Input
                              id={`grade-${submission.id}`}
                              type="number"
                              min={0}
                              max={100}
                              className="tabular w-28"
                              value={editGrades[submission.id] ?? (submission.grade?.toString() || "")}
                              onChange={(event) => handleInlineGradeChange(submission.id, event.target.value)}
                            />
                          </Field>
                          <Field label={t('studentScores.teacherFeedback')} htmlFor={`feedback-${submission.id}`}>
                            <Textarea
                              id={`feedback-${submission.id}`}
                              rows={3}
                              placeholder={t('teacher.assignments.feedbackPlaceholder', "What worked, and what to improve")}
                              value={editFeedback[submission.id] ?? (submission.feedback || "")}
                              onChange={(event) => handleFeedbackChange(submission.id, event.target.value)}
                            />
                          </Field>
                          <Button type="submit" size="sm">{t('teacher.grades.saveGrade')}</Button>
                        </form>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TabsContent>

            <TabsContent value="not-submitted" className="mt-6">
              {studentsWhoHaventSubmitted.length === 0 ? (
                <EmptyState icon={CheckCircle2} title={t('teacher.assignments.allSubmitted')} />
              ) : (
                <ul className="surface divide-y">
                  {studentsWhoHaventSubmitted.map((student) => (
                    <li key={student.student_id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                      <Person size="md" name={student.profiles.full_name} detail={student.profiles.email} src={student.profiles.avatar_url} />
                      <StatusPill tone="amber">{t('studentAssignments.pending')}</StatusPill>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
          </Tabs>
        </>
      )}

      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="sm:max-w-2xl">
          {viewingSubmission && (
            <>
              <DialogHeader>
                <DialogTitle>{viewingSubmission.profiles.full_name}</DialogTitle>
                <DialogDescription>
                  {isCapstone(viewingSubmission) ? t('studentAssignments.capstone') : t('studentAssignments.assignment')} · {t('teacher.assignments.submittedTime')} {submittedOn(viewingSubmission.submitted_at)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6">
                {viewingSubmission.description && (
                  <section>
                    <h3 className="text-sm font-semibold text-forest">{t('teacher.assignments.studentRemarks')}</h3>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-green">{viewingSubmission.description}</p>
                  </section>
                )}
                {(viewingSubmission.project_links?.length > 0 || viewingSubmission.file_url) && (
                  <section>
                    <h3 className="text-sm font-semibold text-forest">{t('teacher.assignments.linksAndFiles', "Links and files")}</h3>
                    <ul className="mt-2 divide-y rounded-lg border">
                      {[...(viewingSubmission.project_links || []), ...(viewingSubmission.file_url ? [viewingSubmission.file_url] : [])].map((link, index) => (
                        <SubmissionLink key={`${link}-${index}`} link={link} onDownload={handleDownloadFile} onOpen={handleOpenLink} />
                      ))}
                    </ul>
                  </section>
                )}
                {viewingSubmission.feedback && (
                  <section className="rounded-lg bg-leaf/70 px-4 py-3.5">
                    <h3 className="text-[0.8125rem] font-semibold text-forest">{t('studentScores.teacherFeedback')}</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-green">{viewingSubmission.feedback}</p>
                  </section>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

/** One link or uploaded file in a submission, with open and download. */
function SubmissionLink({ link, onDownload, onOpen }: { link: string; onDownload: (link: string) => void; onOpen: (link: string) => void }) {
  const { t } = useTranslation();
  const isFile = !/^https?:\/\//i.test(link);
  const canOpen = !isFile || isViewableSubmissionFile(link);
  const Icon = isFile ? Paperclip : ExternalLink;
  return (
    <li className="flex items-center gap-3 px-4 py-2.5">
      <Icon className="h-4 w-4 shrink-0 text-eucalyptus" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-sm text-forest">{isFile ? link.split("/").pop() || link : link}</span>
      {canOpen && <Button size="sm" variant="ghost" onClick={() => onOpen(link)}>{t('teacher.assignments.open', "Open")}</Button>}
      {isFile && (
        <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => onDownload(link)} aria-label={t('teacher.assignments.download', "Download")}>
          <Download />
        </Button>
      )}
    </li>
  );
}

export default TeacherAssignments;
