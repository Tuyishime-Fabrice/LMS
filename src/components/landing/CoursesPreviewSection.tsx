import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CourseCard, CourseCardSkeleton, type CourseCardData } from "@/components/CourseCard";
import { FilterChips } from "@/components/site/FilterChips";
import { EmptyState } from "@/components/shell/page";
import { Button } from "@/components/ui/button";

const CATEGORIES = ["Data & Analytics", "AI & Digital Skills", "Project Management", "MEL", "Business & Finance"];

export const CoursesPreviewSection = () => {
  const [category, setCategory] = useState("All");
  const [courses, setCourses] = useState<CourseCardData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const { data, error } = await supabase
          .from("courses")
          .select("id, title, description, summary, thumbnail_url, level, category, duration, mode, price, is_free, currency, profiles (full_name)")
          .limit(8);
        if (error) throw error;
        setCourses(data || []);
      } catch (error) {
        console.error("Error fetching courses:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  const visible = useMemo(
    () => (category === "All"
      ? courses
      : courses.filter((course) => course.category === category || (!course.category && category === "Data & Analytics"))),
    [courses, category],
  );

  return (
    <section id="courses" className="scroll-mt-20 py-20 lg:py-28">
      <div className="page-x">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-heading">Find the course for your next step</h2>
            <p className="text-lead mt-4">Choose a track to see the courses open for enrolment.</p>
          </div>
          <Button asChild variant="outline" size="lg" className="self-start md:self-auto">
            <Link to="/courses">
              View all courses
              <ArrowRight />
            </Link>
          </Button>
        </div>

        <FilterChips className="mt-9" label="Course track" options={["All", ...CATEGORIES]} value={category} onChange={setCategory} />

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-sm:[&>*:nth-child(n+5)]:hidden" aria-busy={loading}>
          {loading ? (
            [1, 2, 3].map((item) => <CourseCardSkeleton key={item} />)
          ) : visible.length === 0 ? (
            <EmptyState
              className="col-span-full"
              icon={BookOpen}
              title="No courses in this track yet"
              description="New cohorts open regularly. See everything that is available now."
              action={<Button variant="outline" onClick={() => setCategory("All")}>Show all tracks</Button>}
            />
          ) : (
            visible.slice(0, 6).map((course) => <CourseCard key={course.id} course={course} />)
          )}
        </div>
      </div>
    </section>
  );
};
