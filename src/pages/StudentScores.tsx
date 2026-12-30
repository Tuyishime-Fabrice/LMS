import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Award, BookOpen, Target } from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from 'react-i18next';
import { Check, X } from "lucide-react";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import { EmptyState, PageHeader, PageSkeleton, Panel, ProgressBar, StatStrip, StatusPill } from "@/components/shell/page";
import { useDateLocale } from "@/features/learning/hooks";

interface Course {
  id: string;
  title: string;
}

interface QuizScore {
  id: string;
  lesson_title: string;
  score: number;
  total_points: number;
  percentage: number;
  passed: boolean;
  submitted_at: string;
}

interface AssignmentScore {
  title: string;
  grade: number | null;
  feedback: string | null;
  submitted_at: string;
  count?: number; // Number of assignments included in average
}

const StudentScores = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useDateLocale();
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [quizScores, setQuizScores] = useState<QuizScore[]>([]);
  const [assignmentScore, setAssignmentScore] = useState<AssignmentScore | null>(null);

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      fetchCourseScores();
    }
  }, [selectedCourseId]);

  const fetchCourses = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      // Get enrolled courses
      const { data: enrollments, error: enrollError } = await supabase
        .from("course_enrollments")
        .select(`
          course_id,
          courses (
            id,
            title
          )
        `)
        .eq("student_id", user.id);

      if (enrollError) throw enrollError;

      const coursesData = (enrollments || []).map((e: any) => ({
        id: e.courses.id,
        title: e.courses.title
      }));

      setCourses(coursesData);
      if (coursesData.length > 0) {
        setSelectedCourseId(coursesData[0].id);
      }
    } catch (error: any) {
      toast.error("Failed to load courses");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCourseScores = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get all lessons for this course
      const { data: chapters } = await supabase
        .from("course_chapters")
        .select("id")
        .eq("course_id", selectedCourseId);

      const chapterIds = chapters?.map(ch => ch.id) || [];

      const { data: lessons } = await supabase
        .from("course_lessons")
        .select("id, title, content_type")
        .in("chapter_id", chapterIds);

      const lessonIds = lessons?.map(l => l.id) || [];

      // Get quiz attempts with lesson details
      const { data: quizAttempts } = await supabase
        .from("student_quiz_attempts")
        .select("*")
        .eq("student_id", user.id)
        .in("lesson_id", lessonIds)
        .order("submitted_at", { ascending: false });

      // Map quiz scores with lesson titles
      const quizScoresData: QuizScore[] = (quizAttempts || []).map(attempt => {
        const lesson = lessons?.find(l => l.id === attempt.lesson_id);
        const percentage = (attempt.score / attempt.total_points) * 100;
        return {
          id: attempt.id,
          lesson_title: lesson?.title || "Unknown Quiz",
          score: attempt.score,
          total_points: attempt.total_points,
          percentage: percentage,
          passed: attempt.passed,
          submitted_at: attempt.submitted_at
        };
      });

      setQuizScores(quizScoresData);

      // Get assignment scores from BOTH regular assignments AND capstone
      const assignmentGrades: number[] = [];
      let latestFeedback: string | null = null;
      let latestSubmittedAt: string | null = null;

      // 1. Get regular assignment submissions
      const assignmentLessons = lessons?.filter(l => l.content_type === 'assignment') || [];
      const assignmentLessonIds = assignmentLessons.map(l => l.id);

      if (assignmentLessonIds.length > 0) {
        const { data: assignmentSubmissions } = await supabase
          .from("assignment_submissions")
          .select("grade, feedback, submitted_at")
          .eq("student_id", user.id)
          .in("lesson_id", assignmentLessonIds)
          .order("submitted_at", { ascending: false });

        if (assignmentSubmissions && assignmentSubmissions.length > 0) {
          assignmentSubmissions.forEach(sub => {
            if (sub.grade !== null) {
              assignmentGrades.push(sub.grade);
            }
          });
          // Use most recent submission for feedback
          const latest = assignmentSubmissions[0];
          if (latest.feedback) latestFeedback = latest.feedback;
          if (latest.submitted_at) latestSubmittedAt = latest.submitted_at;
        }
      }

      // 2. Get capstone submission
      const { data: capstone } = await supabase
        .from("capstone_projects")
        .select("id, title")
        .eq("course_id", selectedCourseId)
        .single();

      if (capstone) {
        const { data: capstoneSubmission } = await supabase
          .from("capstone_submissions")
          .select("grade, feedback, submitted_at")
          .eq("capstone_project_id", capstone.id)
          .eq("student_id", user.id)
          .single();

        if (capstoneSubmission) {
          if (capstoneSubmission.grade !== null) {
            assignmentGrades.push(capstoneSubmission.grade);
          }
          if (capstoneSubmission.feedback) latestFeedback = capstoneSubmission.feedback;
          if (capstoneSubmission.submitted_at) latestSubmittedAt = capstoneSubmission.submitted_at;
        }
      }

      // 3. Calculate average assignment grade
      if (assignmentGrades.length > 0) {
        const avgGrade = assignmentGrades.reduce((a, b) => a + b, 0) / assignmentGrades.length;
        setAssignmentScore({
          title: assignmentGrades.length > 1 
            ? `${assignmentGrades.length} Assignments` 
            : capstone?.title || "Assignment",
          grade: Math.round(avgGrade),
          feedback: latestFeedback,
          submitted_at: latestSubmittedAt || new Date().toISOString(),
          count: assignmentGrades.length
        });
      } else {
        setAssignmentScore(null);
      }
    } catch (error: any) {
      console.error("Error fetching course scores:", error);
    }
  };

  const getGradeLetter = (grade: number | null) => {
    if (grade === null) return "N/A";
    if (grade >= 90) return "A";
    if (grade >= 80) return "B";
    if (grade >= 70) return "C";
    if (grade >= 60) return "D";
    return "F";
  };

  if (loading) {
    return <AppShell role="student"><PageSkeleton /></AppShell>;
  }

  // Calculate averages for selected course
  const quizAverage = quizScores.length > 0
    ? quizScores.reduce((sum, q) => sum + q.percentage, 0) / quizScores.length
    : null;

  const overallGrade = quizAverage !== null && assignmentScore?.grade !== null && assignmentScore?.grade !== undefined
    ? (quizAverage * 0.5) + (assignmentScore.grade * 0.5)
    : quizAverage !== null
    ? quizAverage
    : (assignmentScore?.grade !== null && assignmentScore?.grade !== undefined) ? assignmentScore.grade : null;

  const percent = (value: number | null | undefined, digits = 1) => (value === null || value === undefined ? "–" : `${value.toFixed(digits)}%`);

  return (
    <AppShell role="student">
      <PageHeader
        title={t('grades.myScores')}
        description={t('grades.trackPerformance')}
        actions={courses.length > 0 && (
          <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
            <SelectTrigger className="w-full sm:w-80" aria-label={t('grades.selectCourse')}>
              <SelectValue placeholder={t('grades.selectCourse')} />
            </SelectTrigger>
            <SelectContent>
              {courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      />

      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={t('courses.noCoursesEnrolled')}
          description={t('courses.notEnrolledYet')}
          action={<Button onClick={() => navigate("/courses")}>{t('dashboard.browseCourses')}</Button>}
        />
      ) : (
        <>
          <StatStrip stats={[
            { label: t('grades.overallPerformance'), value: percent(overallGrade), hint: `${t('assignments.grade')}: ${getGradeLetter(overallGrade)}` },
            { label: t('grades.quizAverage'), value: percent(quizAverage), hint: `${quizScores.length} ${t('grades.totalQuizzes').toLowerCase()}` },
            {
              label: t('grades.assignmentAverage'),
              value: percent(assignmentScore?.grade, 0),
              hint: assignmentScore?.grade != null ? t('assignments.graded') : t('studentScores.notGradedYet'),
            },
          ]} />

          <div className="space-y-6">
            <Panel flush title={t('studentScores.quizScores')} description={t('studentScores.quizScoresDesc')}>
              {quizScores.length === 0 ? (
                <EmptyState bare icon={Target} title={t('grades.noScoresYet')} />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('grades.lesson')}</TableHead>
                      <TableHead className="w-56">{t('grades.score')}</TableHead>
                      <TableHead>{t('grades.status')}</TableHead>
                      <TableHead className="text-right">{t('grades.date')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {quizScores.map((quiz) => (
                      <TableRow key={quiz.id}>
                        <TableCell className="min-w-44 font-medium text-forest">{quiz.lesson_title}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <ProgressBar value={quiz.percentage} size="sm" label={quiz.lesson_title} className="w-20 max-sm:hidden" />
                            <span className="tabular whitespace-nowrap font-semibold text-forest">
                              {quiz.percentage.toFixed(0)}%
                              <span className="ml-2 font-normal text-muted-foreground">{quiz.score}/{quiz.total_points}</span>
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <StatusPill tone={quiz.passed ? "green" : "red"} icon={quiz.passed ? Check : X}>
                            {quiz.passed ? t('grades.passed') : t('grades.failed')}
                          </StatusPill>
                        </TableCell>
                        <TableCell className="tabular whitespace-nowrap text-right text-muted-foreground">
                          {format(new Date(quiz.submitted_at), "d MMM yyyy", { locale })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Panel>

            <Panel
              title={t('grades.assignmentScores')}
              description={assignmentScore?.count && assignmentScore.count > 1
                ? `${t('grades.average')} ${assignmentScore.count} ${t('assignments.assignments')}`
                : undefined}
            >
              {assignmentScore ? (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="text-card-title">{assignmentScore.title}</h3>
                      <p className="mt-0.5 text-meta">
                        {t('assignments.submitted')}: {format(new Date(assignmentScore.submitted_at), "d MMMM yyyy, HH:mm", { locale })}
                      </p>
                    </div>
                    {assignmentScore.grade !== null ? (
                      <p className="tabular font-display text-[1.875rem] font-semibold leading-none tracking-[-0.025em] text-forest">
                        {assignmentScore.grade}<span className="text-base font-medium text-muted-foreground">/100</span>
                      </p>
                    ) : (
                      <StatusPill tone="amber">{t('studentScores.notGradedYet')}</StatusPill>
                    )}
                  </div>
                  {assignmentScore.grade !== null && (
                    <ProgressBar value={assignmentScore.grade} label={t('studentScores.score')} className="mt-4" />
                  )}
                  {assignmentScore.feedback && (
                    <div className="mt-5 rounded-lg bg-leaf/70 px-4 py-3.5">
                      <h4 className="text-[0.8125rem] font-semibold text-forest">{t('studentScores.teacherFeedback')}</h4>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-green">{assignmentScore.feedback}</p>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState bare icon={Award} title={t('studentScores.noAssignmentSubmitted')} className="py-8" />
              )}
            </Panel>
          </div>
        </>
      )}
    </AppShell>
  );
};

export default StudentScores;
