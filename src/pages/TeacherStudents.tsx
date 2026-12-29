import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Users } from "lucide-react";
import { toast } from "sonner";
import { CohortJoinRequests } from "@/components/CohortJoinRequests";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import {
  EmptyState, PageHeader, PageSkeleton, Panel, Person, SearchField, SectionHeader, StatStrip, StatusPill, Toolbar,
} from "@/components/shell/page";
import { useDateLocale } from "@/features/learning/hooks";
import { cn } from "@/lib/utils";

interface Student {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  enrolled_at: string;
  course_id: string;
  course_title: string;
  cohort_name: string | null;
}

interface Course {
  id: string;
  title: string;
  enrolled_count: number;
}

interface CohortInfo {
  name: string;
  studentCount: number;
  courseTitle: string | null;
}

const TeacherStudents = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useDateLocale();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [cohortInfoList, setCohortInfoList] = useState<CohortInfo[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("all");
  const [selectedCohort, setSelectedCohort] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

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
      const { data: coursesData, error: coursesError } = await supabase
        .from("courses")
        .select("id, title")
        .eq("teacher_id", user.id);

      if (coursesError) throw coursesError;

      const courseIds = coursesData?.map(c => c.id) || [];
      setCourses((coursesData || []).map(course => ({ ...course, enrolled_count: 0 })));

      if (courseIds.length === 0) {
        setLoading(false);
        return;
      }

      // Fetch students enrolled in these courses (include profile via FK)
      const { data: enrollmentsData, error: enrollmentsError } = await supabase
        .from("course_enrollments")
        .select(`
          student_id,
          course_id,
          cohort_name,
          enrolled_at,
          courses (
            id,
            title
          ),
          profiles:student_id (
            full_name,
            email,
            avatar_url
          )
        `)
        .in("course_id", courseIds);

      if (enrollmentsError) throw enrollmentsError;

      if (!enrollmentsData || enrollmentsData.length === 0) {
        setStudents([]);
        setLoading(false);
        return;
      }

      // Combine data
      const studentsWithDetails = enrollmentsData.map((enrollment: any) => ({
        id: enrollment.student_id,
        full_name: enrollment.profiles?.full_name || "Unknown",
        email: enrollment.profiles?.email || "",
        avatar_url: enrollment.profiles?.avatar_url || null,
        enrolled_at: enrollment.enrolled_at,
        course_id: enrollment.course_id,
        course_title: enrollment.courses?.title || "Unknown Course",
        cohort_name: enrollment.cohort_name,
      }));

      setStudents(studentsWithDetails);

      // Calculate cohort statistics
      const cohortMap = new Map<string, CohortInfo>();
      studentsWithDetails.forEach((student: Student) => {
        if (student.cohort_name) {
          const existing = cohortMap.get(student.cohort_name);
          if (existing) {
            existing.studentCount++;
          } else {
            cohortMap.set(student.cohort_name, {
              name: student.cohort_name,
              studentCount: 1,
              courseTitle: student.course_title,
            });
          }
        }
      });
      setCohortInfoList(Array.from(cohortMap.values()));
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast.error(t('teacher.students.failedToLoad'));
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesCourse = selectedCourse === "all" || student.course_id === selectedCourse;
    const matchesCohort = selectedCohort === "all" || 
                          (selectedCohort === "none" && !student.cohort_name) ||
                          student.cohort_name === selectedCohort;
    const matchesSearch = student.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.email.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCourse && matchesCohort && matchesSearch;
  });

  // Get unique cohort names for filter dropdown
  const uniqueCohortNames = [...new Set(students.map(s => s.cohort_name).filter(Boolean))] as string[];
  
  // Count students without cohort
  const studentsWithoutCohort = students.filter(s => !s.cohort_name).length;

  if (loading) return <AppShell role="teacher"><PageSkeleton /></AppShell>;

  return (
    <AppShell role="teacher">
      <PageHeader
        title={t('students.students')}
        description={t('teacher.students.manageStudents')}
        actions={<Button variant="outline" onClick={() => navigate("/teacher/cohorts")}>{t('teacher.students.manageCohorts')}</Button>}
      />

      <StatStrip stats={[
        { label: t('teacher.students.totalStudents'), value: students.length },
        { label: t('courses.courses'), value: courses.length },
        { label: t('teacher.students.cohorts'), value: cohortInfoList.length },
        {
          label: t('teacher.students.noCohort'),
          value: studentsWithoutCohort,
          tone: studentsWithoutCohort > 0 ? "attention" : "default",
          onClick: () => setSelectedCohort("none"),
        },
      ]} />

      <div className="mb-8 empty:hidden"><CohortJoinRequests /></div>

      {cohortInfoList.length > 0 && (
        <section aria-labelledby="cohort-overview" className="mb-8">
          <SectionHeader id="cohort-overview" title={t('teacher.students.cohorts')} />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {cohortInfoList.map((cohort) => {
              const active = selectedCohort === cohort.name;
              return (
                <button
                  key={cohort.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCohort(active ? "all" : cohort.name)}
                  className={cn("surface surface-interactive flex items-center justify-between gap-4 px-5 py-4 text-left", active && "border-forest ring-1 ring-forest")}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-card-title">{cohort.name}</span>
                    <span className="block truncate text-meta">{cohort.courseTitle}</span>
                  </span>
                  <span className="tabular shrink-0 text-right font-display text-xl font-semibold text-forest">
                    {cohort.studentCount}
                    <span className="block font-sans text-xs font-normal text-muted-foreground">
                      {cohort.studentCount === 1 ? t('teacher.students.studentSingular') : t('teacher.students.studentPlural')}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <Toolbar>
        <SearchField placeholder={t('teacher.students.searchByName')} value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
        <Select value={selectedCourse} onValueChange={setSelectedCourse}>
          <SelectTrigger className="w-full sm:w-60" aria-label={t('teacher.students.course')}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('teacher.students.allCourses')}</SelectItem>
            {courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={selectedCohort} onValueChange={setSelectedCohort}>
          <SelectTrigger className="w-full sm:w-52" aria-label={t('teacher.students.cohort')}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('teacher.students.allCohorts')}</SelectItem>
            <SelectItem value="none">{t('teacher.students.noCohort')}</SelectItem>
            {uniqueCohortNames.map((cohortName) => <SelectItem key={cohortName} value={cohortName}>{cohortName}</SelectItem>)}
          </SelectContent>
        </Select>
      </Toolbar>

      <Panel flush>
        {filteredStudents.length === 0 ? (
          <EmptyState bare icon={Users} title={t('teacher.students.noStudentsFound')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('teacher.students.student')}</TableHead>
                <TableHead>{t('teacher.students.course')}</TableHead>
                <TableHead>{t('teacher.students.cohort')}</TableHead>
                <TableHead className="text-right">{t('teacher.students.enrolled')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.map((student) => (
                <TableRow key={`${student.id}-${student.course_id}`}>
                  <TableCell><Person name={student.full_name} detail={student.email} src={student.avatar_url} /></TableCell>
                  <TableCell className="min-w-44">{student.course_title}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {student.cohort_name ? <StatusPill>{student.cohort_name}</StatusPill> : <span className="text-muted-foreground">{t('teacher.students.noCohort')}</span>}
                  </TableCell>
                  <TableCell className="tabular whitespace-nowrap text-right text-muted-foreground">
                    {format(new Date(student.enrolled_at), "d MMM yyyy", { locale })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
      <p className="mt-3 text-meta" aria-live="polite">{t('teacher.students.studentsFound', { count: filteredStudents.length })}</p>
    </AppShell>
  );
};

export default TeacherStudents;
