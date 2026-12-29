import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/shell/AppShell";
import { format } from "date-fns";
import {
  EmptyState, PageHeader, PageSkeleton, Panel, Person, ProgressBar, SearchField, StatStrip, Toolbar,
} from "@/components/shell/page";

interface StudentProgress {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  total_courses: number;
  total_lessons: number;
  completed_lessons: number;
  progress_percentage: number;
  last_activity: string | null;
}

interface CourseProgress {
  course_id: string;
  course_title: string;
  teacher_name: string;
  enrolled_at: string;
  total_lessons: number;
  completed_lessons: number;
  progress_percentage: number;
  last_lesson_completed: string | null;
}

interface Course { id: string; title: string; }

export default function AdminStudentProgress() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<StudentProgress[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<StudentProgress[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<string>("all");
  const [selectedStudent, setSelectedStudent] = useState<{ student: StudentProgress; courses: CourseProgress[] } | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => { checkAdminAccess(); }, []);
  useEffect(() => { filterStudents(); }, [students, searchQuery, selectedCourse]);

  const checkAdminAccess = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/auth"); return; }
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      if (profile?.role !== "admin") { toast.error("Access denied"); navigate("/"); return; }
      await fetchData();
    } catch (error) { console.error("Error:", error); navigate("/"); }
  };

  const fetchData = async () => {
    try {
      // Fetch all courses for filter
      const { data: coursesData } = await supabase.from("courses").select("id, title").order("title");
      setCourses(coursesData || []);

      // Use RPC function to get all student progress (bypasses RLS)
      const { data: progressData, error } = await supabase.rpc("get_all_student_progress");
      
      if (error) {
        console.error("RPC error:", error);
        throw error;
      }

      // Group by student
      const studentMap = new Map<string, StudentProgress>();
      
      (progressData || []).forEach((row: any) => {
        const existing = studentMap.get(row.student_id);
        if (existing) {
          existing.total_courses += 1;
          existing.total_lessons += Number(row.total_lessons) || 0;
          existing.completed_lessons += Number(row.completed_lessons) || 0;
          if (row.last_activity && (!existing.last_activity || new Date(row.last_activity) > new Date(existing.last_activity))) {
            existing.last_activity = row.last_activity;
          }
        } else {
          studentMap.set(row.student_id, {
            id: row.student_id,
            full_name: row.student_name || "Unknown",
            email: row.student_email || "",
            phone: row.student_phone || null,
            total_courses: 1,
            total_lessons: Number(row.total_lessons) || 0,
            completed_lessons: Number(row.completed_lessons) || 0,
            progress_percentage: 0,
            last_activity: row.last_activity
          });
        }
      });

      // Calculate progress percentage for each student
      const students = Array.from(studentMap.values()).map(s => ({
        ...s,
        progress_percentage: s.total_lessons > 0 ? Math.round((s.completed_lessons / s.total_lessons) * 100) : 0
      }));

      setStudents(students);
    } catch (error) { console.error("Error:", error); toast.error("Failed to load data"); }
    finally { setLoading(false); }
  };


  const filterStudents = async () => {
    let filtered = students;
    
    if (searchQuery) {
      filtered = filtered.filter(s => s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) || s.email.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    if (selectedCourse !== "all") {
      // Filter students enrolled in selected course
      const { data: enrollments } = await supabase.from("course_enrollments").select("student_id").eq("course_id", selectedCourse);
      const enrolledIds = enrollments?.map(e => e.student_id) || [];
      filtered = filtered.filter(s => enrolledIds.includes(s.id));
    }

    setFilteredStudents(filtered);
  };

  const fetchStudentDetail = async (student: StudentProgress) => {
    setLoadingDetail(true);
    try {
      // Use RPC function to get progress data for this student
      const { data: progressData, error } = await supabase.rpc("get_all_student_progress");
      
      if (error) throw error;

      // Filter for this student
      const studentCourses = (progressData || []).filter((row: any) => row.student_id === student.id);

      const courseProgress: CourseProgress[] = studentCourses.map((row: any) => ({
        course_id: row.course_id,
        course_title: row.course_title || "Unknown",
        teacher_name: row.teacher_name || "Unknown",
        enrolled_at: row.enrolled_at,
        total_lessons: Number(row.total_lessons) || 0,
        completed_lessons: Number(row.completed_lessons) || 0,
        progress_percentage: row.progress_percentage || 0,
        last_lesson_completed: row.last_activity
      }));

      setSelectedStudent({ student, courses: courseProgress });
      setShowDetailDialog(true);
    } catch (error) { console.error("Error:", error); toast.error("Failed to load details"); }
    finally { setLoadingDetail(false); }
  };

  if (loading) return <AppShell role="admin"><PageSkeleton /></AppShell>;

  const avgProgress = students.length > 0 ? Math.round(students.reduce((sum, student) => sum + student.progress_percentage, 0) / students.length) : 0;
  const completed = students.filter((student) => student.progress_percentage === 100).length;
  const inProgress = students.filter((student) => student.progress_percentage > 0 && student.progress_percentage < 100).length;
  const day = (date: string) => format(new Date(date), "d MMM yyyy");

  return (
    <AppShell role="admin">
      <PageHeader title="Student progress" description="How far each student is through the courses they joined." />

      <StatStrip stats={[
        { label: "Students", value: students.length },
        { label: "Average progress", value: `${avgProgress}%` },
        { label: "In progress", value: inProgress },
        { label: "Completed everything", value: completed },
      ]} />

      <Toolbar>
        <SearchField placeholder="Search by name or email" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
        <Select value={selectedCourse} onValueChange={setSelectedCourse}>
          <SelectTrigger className="w-full sm:w-72" aria-label="Course"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All courses</SelectItem>
            {courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}
          </SelectContent>
        </Select>
      </Toolbar>

      <Panel flush>
        {filteredStudents.length === 0 ? (
          <EmptyState bare icon={GraduationCap} title="No students found" description="Progress appears here once students join a course." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead className="w-56">Progress</TableHead>
                <TableHead className="text-right">Lessons</TableHead>
                <TableHead className="text-right">Courses</TableHead>
                <TableHead>Last activity</TableHead>
                <TableHead><span className="sr-only">Details</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.map((student) => (
                <TableRow key={student.id}>
                  <TableCell><Person name={student.full_name} detail={[student.email, student.phone].filter(Boolean).join(" · ")} /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <ProgressBar size="sm" value={student.progress_percentage} label={`Progress of ${student.full_name}`} className="w-28" />
                      <span className="tabular text-sm font-semibold text-forest">{student.progress_percentage}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="tabular text-right">{student.completed_lessons}/{student.total_lessons}</TableCell>
                  <TableCell className="tabular text-right">{student.total_courses}</TableCell>
                  <TableCell className="tabular whitespace-nowrap text-muted-foreground">{student.last_activity ? day(student.last_activity) : "Never"}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => fetchStudentDetail(student)} disabled={loadingDetail}>Details</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedStudent?.student.full_name}</DialogTitle>
            <DialogDescription>{[selectedStudent?.student.email, selectedStudent?.student.phone].filter(Boolean).join(" · ")}</DialogDescription>
          </DialogHeader>
          {selectedStudent && (
            <div>
              <StatStrip className="mb-6" stats={[
                { label: "Courses", value: selectedStudent.courses.length },
                { label: "Lessons done", value: `${selectedStudent.student.completed_lessons}/${selectedStudent.student.total_lessons}` },
                { label: "Overall", value: `${selectedStudent.student.progress_percentage}%` },
              ]} />
              {selectedStudent.courses.length === 0 ? (
                <EmptyState bare icon={BookOpen} title="No courses yet" className="py-8" />
              ) : (
                <ul className="divide-y rounded-lg border">
                  {selectedStudent.courses.map((course) => (
                    <li key={course.course_id} className="px-5 py-4">
                      <div className="flex items-baseline justify-between gap-4">
                        <p className="text-sm font-semibold text-forest">{course.course_title}</p>
                        <span className="tabular text-sm font-semibold text-forest">{course.progress_percentage}%</span>
                      </div>
                      <ProgressBar size="sm" value={course.progress_percentage} label={course.course_title} className="my-2.5" />
                      <p className="text-meta">
                        {[
                          course.teacher_name,
                          `${course.completed_lessons}/${course.total_lessons} lessons`,
                          `enrolled ${day(course.enrolled_at)}`,
                          course.last_lesson_completed && `last lesson ${day(course.last_lesson_completed)}`,
                        ].filter(Boolean).join(" · ")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
