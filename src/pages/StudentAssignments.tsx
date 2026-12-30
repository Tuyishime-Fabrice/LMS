import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { FileText, Upload, Calendar } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sanitizeFileName, validateSubmissionFile } from "@/lib/submissionFiles";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import {
  EmptyState, PageHeader, PageSkeleton, SearchField, StatStrip, StatusPill, Toolbar, type PillTone, type Stat,
} from "@/components/shell/page";
import { useDateLocale } from "@/features/learning/hooks";

interface Assignment {
  id: string;
  title: string;
  description: string;
  due_date: string | null;
  course_title: string;
  course_id: string;
  type: 'assignment' | 'capstone';
  submission: {
    id: string;
    submitted_at: string;
    grade: number | null;
    feedback: string | null;
  } | null;
}

const StudentAssignments = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useDateLocale();
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [selectedAssignment, setSelectedAssignment] = useState<string>("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [remarks, setRemarks] = useState("");
  const [uploading, setUploading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const handleFileSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;

    const validation = selectedFile ? validateSubmissionFile(selectedFile) : { valid: true };
    if (!validation.valid) {
      toast.error(validation.error || "This file cannot be uploaded.");
      event.target.value = "";
      setUploadFile(null);
      return;
    }

    setUploadFile(selectedFile);
  };

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setStudentId(user.id);
      await fetchAssignments();
      await fetchEnrolledCourses();
    };
    init();
  }, []);

  const fetchEnrolledCourses = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("course_enrollments")
        .select(`
          course_id,
          courses (
            id,
            title
          )
        `)
        .eq("student_id", user.id);

      if (error) throw error;
      setEnrolledCourses(data || []);
    } catch (error: any) {
      console.error("Error fetching enrolled courses:", error);
    }
  };

  const fetchAssignments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data: enrollments, error: enrollError } = await supabase
        .from("course_enrollments")
        .select("course_id")
        .eq("student_id", user.id);

      if (enrollError) throw enrollError;

      const courseIds = enrollments?.map(e => e.course_id) || [];

      if (courseIds.length === 0) {
        setAssignments([]);
        setLoading(false);
        return;
      }

      const [regularAssignmentsResult, capstonesResult] = await Promise.all([
        supabase
          .from("course_lessons")
          .select(`
            id,
            title,
            description,
            course_chapters!inner (
              course_id,
              courses (
                title
              )
            )
          `)
          .eq("content_type", "assignment")
          .in("course_chapters.course_id", courseIds),
        
        supabase
          .from("capstone_projects")
          .select(`
            id,
            title,
            description,
            due_date,
            course_id,
            courses (
              title
            )
          `)
          .in("course_id", courseIds)
      ]);

      if (regularAssignmentsResult.error) throw regularAssignmentsResult.error;
      if (capstonesResult.error) throw capstonesResult.error;

      const regularAssignments = (regularAssignmentsResult.data || []).map((lesson: any) => ({
        id: lesson.id,
        title: lesson.title,
        description: lesson.description,
        due_date: null,
        course_id: lesson.course_chapters.course_id,
        courses: lesson.course_chapters.courses
      }));
      const capstones = capstonesResult.data || [];

      const regularAssignmentIds = regularAssignments.map(a => a.id);
      let assignmentSubmissions: any[] = [];
      if (regularAssignmentIds.length > 0) {
        const { data: assignmentSubmissionsData } = await supabase
          .from("assignment_submissions")
          .select("*")
          .eq("student_id", user.id)
          .in("lesson_id", regularAssignmentIds);
        assignmentSubmissions = assignmentSubmissionsData || [];
      }

      const capstoneIds = capstones.map(c => c.id);
      let capstoneSubmissions: any[] = [];
      if (capstoneIds.length > 0) {
        const { data: capstoneSubmissionsData } = await supabase
          .from("capstone_submissions")
          .select("*")
          .eq("student_id", user.id)
          .in("capstone_project_id", capstoneIds);
        capstoneSubmissions = capstoneSubmissionsData || [];
      }

      const regularAssignmentsData = regularAssignments.map((assignment: any) => {
        const submission = assignmentSubmissions?.find(s => s.lesson_id === assignment.id);
        return {
          id: assignment.id,
          title: assignment.title,
          description: assignment.description,
          due_date: assignment.due_date,
          course_title: assignment.courses.title,
          course_id: assignment.course_id,
          type: 'assignment' as const,
          submission: submission ? {
            id: submission.id,
            submitted_at: submission.submitted_at,
            grade: submission.grade,
            feedback: submission.feedback
          } : null
        };
      });

      const capstoneData = capstones.map((capstone: any) => {
        const submission = capstoneSubmissions?.find(s => s.capstone_project_id === capstone.id);
        return {
          id: capstone.id,
          title: capstone.title,
          description: capstone.description,
          due_date: capstone.due_date,
          course_title: capstone.courses.title,
          course_id: capstone.course_id,
          type: 'capstone' as const,
          submission: submission ? {
            id: submission.id,
            submitted_at: submission.submitted_at,
            grade: submission.grade,
            feedback: submission.feedback
          } : null
        };
      });

      const allAssignments = [...regularAssignmentsData, ...capstoneData].sort((a, b) => {
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      });

      setAssignments(allAssignments);
    } catch (error: any) {
      toast.error("Failed to load assignments");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedCourse || !selectedAssignment || !uploadFile || !studentId) {
      toast.error("Please fill all required fields");
      return;
    }

    const validation = validateSubmissionFile(uploadFile);
    if (!validation.valid) {
      toast.error(validation.error || "This file cannot be uploaded.");
      return;
    }

    setUploading(true);
    try {
      const assignment = assignments.find(a => a.id === selectedAssignment);
      const filePath = `capstone-submissions/${selectedAssignment}/${studentId}/${Date.now()}-${sanitizeFileName(uploadFile.name)}`;
      
      const { data, error: uploadError } = await supabase.storage
        .from('lesson-files')
        .upload(filePath, uploadFile, { cacheControl: "3600", upsert: false });

      if (uploadError) throw uploadError;
      
      if (assignment?.type === 'capstone') {
        const { error: insertError } = await supabase
          .from('capstone_submissions')
          .upsert({
            capstone_project_id: selectedAssignment,
            student_id: studentId,
            project_links: [data.path],
            description: remarks.trim() || null,
            submitted_at: new Date().toISOString(),
          }, { onConflict: "capstone_project_id,student_id" });

        if (insertError) throw insertError;
      } else {
        const { error: insertError } = await supabase
          .from('assignment_submissions')
          .upsert({
            lesson_id: selectedAssignment,
            student_id: studentId,
            project_links: [data.path],
            description: remarks.trim() || null,
            submitted_at: new Date().toISOString(),
          }, { onConflict: "lesson_id,student_id" });

        if (insertError) throw insertError;
      }

      toast.success("Assignment uploaded successfully!");
      setShowUploadDialog(false);
      setSelectedCourse("");
      setSelectedAssignment("");
      setUploadFile(null);
      setRemarks("");
      fetchAssignments();
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "Failed to upload assignment");
    } finally {
      setUploading(false);
    }
  };

  const getStatus = (assignment: Assignment): { label: string; tone: PillTone } => {
    if (assignment.submission) {
      return assignment.submission.grade !== null
        ? { label: t('assignments.graded'), tone: "green" }
        : { label: t('assignments.submitted'), tone: "blue" };
    }
    if (assignment.due_date && new Date(assignment.due_date) < new Date()) {
      return { label: t('assignments.overdue'), tone: "red" };
    }
    return { label: t('assignments.pending'), tone: "amber" };
  };

  if (loading) {
    return <AppShell role="student"><PageSkeleton /></AppShell>;
  }

  const courseAssignments = selectedCourse 
    ? assignments.filter(a => a.course_id === selectedCourse && !a.submission)
    : [];

  const filteredAssignments = assignments.filter(assignment => {
    const matchesSearch = assignment.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         assignment.course_title.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterStatus === "pending") return !assignment.submission && matchesSearch;
    if (filterStatus === "submitted") return assignment.submission && assignment.submission.grade === null && matchesSearch;
    if (filterStatus === "graded") return assignment.submission && assignment.submission.grade !== null && matchesSearch;
    return matchesSearch;
  });

  const graded = assignments.filter((a) => a.submission && a.submission.grade !== null);
  const pendingCount = assignments.filter((a) => !a.submission).length;
  const stats: Stat[] = [
    { label: t('studentAssignments.pending'), value: pendingCount, tone: pendingCount > 0 ? "attention" : "default" },
    { label: t('studentAssignments.submitted'), value: assignments.filter((a) => a.submission && a.submission.grade === null).length },
    { label: t('studentAssignments.graded'), value: graded.length },
    {
      label: t('studentAssignments.avgGrade'),
      value: graded.length ? `${Math.round(graded.reduce((sum, a) => sum + (a.submission?.grade || 0), 0) / graded.length)}%` : "–",
    },
  ];

  return (
    <AppShell role="student">
      <PageHeader
        title={t('assignments.myAssignments')}
        description={t('assignments.viewSubmitAssignments')}
        actions={
          <Button onClick={() => setShowUploadDialog(true)}>
            <Upload />
            {t('studentAssignments.uploadAssignment')}
          </Button>
        }
      />
      <StatStrip stats={stats} />

      <Toolbar>
        <SearchField
          placeholder={t('studentAssignments.searchAssignments')}
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
        />
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-full sm:w-48" aria-label={t('grades.status')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('studentAssignments.allStatus')}</SelectItem>
            <SelectItem value="pending">{t('studentAssignments.pending')}</SelectItem>
            <SelectItem value="submitted">{t('studentAssignments.submitted')}</SelectItem>
            <SelectItem value="graded">{t('studentAssignments.graded')}</SelectItem>
          </SelectContent>
        </Select>
      </Toolbar>

      {filteredAssignments.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t('studentAssignments.noAssignmentsFound')}
          description={enrolledCourses.length === 0 ? t('studentAssignments.enrollInCourses') : t('studentAssignments.noAssignmentsMatch')}
          action={enrolledCourses.length === 0 && (
            <Button onClick={() => navigate("/courses")}>{t('slider.browseCourses')}</Button>
          )}
        />
      ) : (
        <ul className="surface divide-y overflow-hidden">
          {filteredAssignments.map((assignment) => {
            const status = getStatus(assignment);
            const { submission } = assignment;
            return (
              <li key={assignment.id} className="px-5 py-5 sm:px-6">
                <div className="grid gap-x-8 gap-y-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-meta">
                      <StatusPill tone={status.tone}>{status.label}</StatusPill>
                      <span>
                        {assignment.type === 'capstone' ? t('studentAssignments.capstone') : t('studentAssignments.assignment')}
                        {" · "}{assignment.course_title}
                      </span>
                    </p>
                    <h2 className="mt-2 text-card-title">{assignment.title}</h2>
                    {assignment.description && (
                      <p className="mt-1 line-clamp-2 max-w-3xl text-sm leading-6 text-muted-foreground">{assignment.description}</p>
                    )}
                    {(assignment.due_date || submission) && (
                      <p className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem] leading-5 text-slate-green">
                        {assignment.due_date && (
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-eucalyptus" aria-hidden />
                            {t('studentAssignments.due')}: {format(new Date(assignment.due_date), "d MMM yyyy", { locale })}
                          </span>
                        )}
                        {submission && (
                          <span>{t('studentAssignments.submitted')}: {format(new Date(submission.submitted_at), "d MMM yyyy", { locale })}</span>
                        )}
                      </p>
                    )}
                  </div>
                  {submission && submission.grade !== null ? (
                    <p className="tabular font-display text-[1.75rem] font-semibold leading-none tracking-[-0.025em] text-forest sm:text-right">
                      {submission.grade}<span className="text-base font-medium text-muted-foreground">/100</span>
                    </p>
                  ) : !submission && (
                    <Button variant="outline" size="sm" onClick={() => navigate(`/course/${assignment.course_id}`)}>
                      {t('studentAssignments.viewDetails')}
                    </Button>
                  )}
                </div>
                {submission?.feedback && (
                  <div className="mt-4 rounded-lg bg-leaf/70 px-4 py-3.5">
                    <p className="text-[0.8125rem] font-semibold text-forest">{t('studentScores.teacherFeedback')}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-green">{submission.feedback}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t('studentAssignments.uploadAssignment')}</DialogTitle>
            <DialogDescription>
              {t('studentAssignments.selectCourseAssignment')}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div className="space-y-2">
              <Label>{t('studentAssignments.course')}</Label>
              <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                <SelectTrigger>
                  <SelectValue placeholder={t('studentAssignments.selectCourse')} />
                </SelectTrigger>
                <SelectContent>
                  {enrolledCourses.map((enrollment: any) => (
                    <SelectItem key={enrollment.course_id} value={enrollment.course_id}>
                      {enrollment.courses.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedCourse && (
              <div className="space-y-2">
                <Label>{t('studentAssignments.assignment')}</Label>
                <Select value={selectedAssignment} onValueChange={setSelectedAssignment}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('studentAssignments.selectAssignment')} />
                  </SelectTrigger>
                  <SelectContent>
                    {courseAssignments.map((assignment) => (
                      <SelectItem key={assignment.id} value={assignment.id}>
                        {assignment.title} ({assignment.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {selectedAssignment && (
              <>
                <div className="space-y-2">
                  <Label>{t('studentAssignments.uploadFile')}</Label>
                  <div>
                    <Input
                      type="file"
                      onChange={handleFileSelection}
                      className="peer sr-only"
                      id="file-upload"
                    />
                    <label
                      htmlFor="file-upload"
                      className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-eucalyptus bg-ivory/60 px-6 py-8 text-center transition-colors hover:border-forest hover:bg-leaf/60 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2"
                    >
                      <Upload className="mb-3 h-5 w-5 text-forest" aria-hidden />
                      <p className="text-sm font-semibold text-forest">
                        {uploadFile ? uploadFile.name : t('studentAssignments.clickToUpload')}
                      </p>
                      <p className="mt-1 text-meta">{t('studentAssignments.fileTypes')}</p>
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>{t('studentAssignments.remarksOptional')}</Label>
                  <Textarea
                    placeholder={t('studentAssignments.remarksPlaceholder')}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={3}
                  />
                </div>

                <Button
                  onClick={handleUpload}
                  disabled={uploading || !uploadFile}
                  size="lg"
                  className="w-full"
                >
                  {uploading ? t('studentAssignments.uploading') : t('studentAssignments.submitAssignment')}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default StudentAssignments;
