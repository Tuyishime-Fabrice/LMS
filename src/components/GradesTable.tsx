import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { ClipboardCheck } from "lucide-react";
import { format } from "date-fns";
import {
  EmptyState, Panel, Person, SearchField, SkeletonBlock, StatStrip, StatusPill, Toolbar,
} from "@/components/shell/page";
import { useDateLocale } from "@/features/learning/hooks";

interface QuizGrade {
  id: string;
  student_name: string;
  student_email: string;
  course_title: string;
  lesson_title: string;
  chapter_title: string;
  score: number;
  total_points: number;
  percentage: number;
  passed: boolean;
  submitted_at: string;
}

interface GradesTableProps {
  teacherId?: string;
  studentId?: string;
  showFilters?: boolean;
}

export function GradesTable({ teacherId, studentId, showFilters = true }: GradesTableProps) {
  const { t } = useTranslation();
  const locale = useDateLocale();
  const [grades, setGrades] = useState<QuizGrade[]>([]);
  const [filteredGrades, setFilteredGrades] = useState<QuizGrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetchGrades();
  }, [teacherId, studentId]);

  useEffect(() => {
    filterGrades();
  }, [grades, searchTerm, courseFilter]);

  const fetchGrades = async () => {
    try {
      setLoading(true);

      // If teacherId is provided, derive allowed lesson IDs first
      let lessonIdsForTeacher: string[] = [];
      if (teacherId) {
        const { data: courses } = await supabase
          .from("courses")
          .select("id, title")
          .eq("teacher_id", teacherId);

        const courseIds = (courses || []).map((c: any) => c.id);
        if (courseIds.length === 0) {
          setGrades([]);
          setCourses([]);
          return;
        }

        const { data: chapters } = await supabase
          .from("course_chapters")
          .select("id")
          .in("course_id", courseIds);

        const chapterIds = (chapters || []).map((ch: any) => ch.id);
        if (chapterIds.length === 0) {
          setGrades([]);
          setCourses([]);
          return;
        }

        const { data: lessons } = await supabase
          .from("course_lessons")
          .select("id")
          .in("chapter_id", chapterIds)
          .eq("content_type", "quiz");

        lessonIdsForTeacher = (lessons || []).map((l: any) => l.id);
        if (lessonIdsForTeacher.length === 0) {
          setGrades([]);
          setCourses([]);
          return;
        }
      }

      let query = supabase
        .from("student_quiz_attempts")
        .select(`
          id,
          score,
          total_points,
          passed,
          submitted_at,
          student:student_id (
            id,
            full_name,
            email
          ),
          lesson:lesson_id (
            id,
            title,
            chapter:chapter_id (
              id,
              title,
              course:course_id (
                id,
                title,
                teacher_id
              )
            )
          )
        `)
        .order("submitted_at", { ascending: false });

      if (teacherId) {
        query = query.in("lesson_id", lessonIdsForTeacher);
      } else if (studentId) {
        query = query.eq("student_id", studentId);
      }

      const { data, error } = await query;

      if (error) throw error;

      const formattedGrades: QuizGrade[] = (data || []).map((attempt: any) => ({
        id: attempt.id,
        student_name: attempt.student?.full_name || t('gradesTable.unknown'),
        student_email: attempt.student?.email || "",
        course_title: attempt.lesson?.chapter?.course?.title || t('gradesTable.unknownCourse'),
        chapter_title: attempt.lesson?.chapter?.title || t('gradesTable.unknownChapter'),
        lesson_title: attempt.lesson?.title || t('gradesTable.unknownQuiz'),
        score: attempt.score,
        total_points: attempt.total_points,
        percentage: Math.round((attempt.score / attempt.total_points) * 100),
        passed: attempt.passed,
        submitted_at: attempt.submitted_at,
      }));

      setGrades(formattedGrades);

      // Extract unique courses for filter
      const uniqueCourses = Array.from(
        new Map(
          formattedGrades.map((g) => [g.course_title, { id: g.course_title, title: g.course_title }])
        ).values()
      );
      setCourses(uniqueCourses);
    } catch (error) {
      console.error("Error fetching grades:", error);
      toast({
        title: t('common.error'),
        description: t('gradesTable.failedToLoad'),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filterGrades = () => {
    let filtered = [...grades];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (grade) =>
          grade.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          grade.course_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          grade.lesson_title.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Course filter
    if (courseFilter !== "all") {
      filtered = filtered.filter((grade) => grade.course_title === courseFilter);
    }

    setFilteredGrades(filtered);
  };

  const exportToCSV = () => {
    const headers = ["Student", "Email", "Course", "Chapter", "Quiz", "Marks", "Percentage", "Status", "Date"];
    const rows = filteredGrades.map((g) => [
      g.student_name,
      g.student_email,
      g.course_title,
      g.chapter_title,
      g.lesson_title,
      `${g.score}/${g.total_points}`,
      `${g.percentage}%`,
      g.passed ? "Passed" : "Failed",
      new Date(g.submitted_at).toLocaleDateString(),
    ]);

    const csvContent = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quiz-grades-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  const getAverageScore = () => {
    if (filteredGrades.length === 0) return 0;
    const avg = filteredGrades.reduce((sum, g) => sum + g.percentage, 0) / filteredGrades.length;
    return Math.round(avg);
  };

  const getPassRate = () => {
    if (filteredGrades.length === 0) return 0;
    const passed = filteredGrades.filter((g) => g.passed).length;
    return Math.round((passed / filteredGrades.length) * 100);
  };

  if (loading) {
    return <div aria-busy="true" className="space-y-5"><SkeletonBlock className="h-28" /><SkeletonBlock className="h-72" /></div>;
  }

  return (
    <div>
      <StatStrip stats={[
        { label: t('gradesTable.totalAttempts'), value: filteredGrades.length },
        { label: t('gradesTable.averageScore'), value: filteredGrades.length ? `${getAverageScore()}%` : "–" },
        { label: t('gradesTable.passRate'), value: filteredGrades.length ? `${getPassRate()}%` : "–" },
      ]} />

      {showFilters && (
        <Toolbar>
          <SearchField placeholder={t('gradesTable.searchPlaceholder')} value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
          <Select value={courseFilter} onValueChange={setCourseFilter}>
            <SelectTrigger className="w-full sm:w-60" aria-label={t('gradesTable.course')}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('gradesTable.allCourses')}</SelectItem>
              {courses.map((course) => <SelectItem key={course.id} value={course.title}>{course.title}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={exportToCSV} variant="outline"><Download />{t('gradesTable.exportCSV')}</Button>
        </Toolbar>
      )}

      <Panel flush>
        {filteredGrades.length === 0 ? (
          <EmptyState bare icon={ClipboardCheck} title={t('gradesTable.noQuizGrades')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {!studentId && <TableHead>{t('gradesTable.student')}</TableHead>}
                <TableHead>{t('gradesTable.quiz')}</TableHead>
                <TableHead className="text-right">{t('gradesTable.marks')}</TableHead>
                <TableHead>{t('gradesTable.status')}</TableHead>
                <TableHead className="text-right">{t('gradesTable.date')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredGrades.map((grade) => (
                <TableRow key={grade.id}>
                  {!studentId && <TableCell><Person name={grade.student_name} detail={grade.student_email} /></TableCell>}
                  <TableCell className="min-w-52">
                    <p className="font-medium text-forest">{grade.lesson_title}</p>
                    <p className="text-meta">{grade.course_title}, {grade.chapter_title}</p>
                  </TableCell>
                  <TableCell className="tabular whitespace-nowrap text-right font-semibold text-forest">
                    {grade.percentage}%
                    <span className="block text-xs font-normal text-muted-foreground">{grade.score}/{grade.total_points}</span>
                  </TableCell>
                  <TableCell>
                    <StatusPill tone={grade.passed ? "green" : "red"}>{grade.passed ? t('gradesTable.passed') : t('gradesTable.failed')}</StatusPill>
                  </TableCell>
                  <TableCell className="tabular whitespace-nowrap text-right text-muted-foreground">
                    {format(new Date(grade.submitted_at), "d MMM yyyy", { locale })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </div>
  );
}
