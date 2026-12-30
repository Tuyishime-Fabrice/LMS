import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { beginPaymentSignUp } from "@/lib/coursePaymentReturn";
import { Button } from "@/components/ui/button";
import { BookOpen, SearchX } from "lucide-react";
import { toast } from "sonner";
import { CourseCard, CourseCardSkeleton, isPaidCourse } from "@/components/CourseCard";
import { CatalogueLayout } from "@/components/site/CatalogueLayout";
import { FilterChips } from "@/components/site/FilterChips";
import { EmptyState, SearchField } from "@/components/shell/page";
import { PurchaseDialog } from "@/components/PurchaseDialog";
import { useTranslation } from "react-i18next";

type Course = {
  id: string;
  title: string;
  description: string | null;
  summary?: string | null;
  category?: string | null;
  level?: string | null;
  duration?: string | null;
  mode?: string | null;
  thumbnail_url: string | null;
  teacher_id: string;
  price: number | null;
  is_free: boolean | null;
  currency: string | null;
  requirements: string | null;
  created_at: string;
};

const BrowseCourses = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<string>>(new Set());
  const [enrollingCourseId, setEnrollingCourseId] = useState<string | null>(null);
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const [purchaseCourse, setPurchaseCourse] = useState<Course | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const allTracks = t('browseCourses.allTracks', "All");
  const [category, setCategory] = useState(allTracks);

  const setQuery = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set("q", value); else next.delete("q");
    setSearchParams(next, { replace: true });
  };

  const categories = useMemo(
    () => [allTracks, ...Array.from(new Set(courses.map((course) => course.category).filter((name): name is string => !!name))).sort()],
    [courses, allTracks],
  );
  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return courses.filter((course) =>
      (category === allTracks || course.category === category)
      && (!term || [course.title, course.summary, course.description, course.category].some((text) => text?.toLowerCase().includes(term))));
  }, [courses, category, allTracks, query]);

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    const fetchUserAndEnrollments = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        const { data: enrollments } = await supabase
          .from("course_enrollments")
          .select("course_id")
          .eq("student_id", user.id);
        const ids = new Set<string>((enrollments || []).map((e: any) => e.course_id));
        setEnrolledCourseIds(ids);
      } else {
        setUserId(null);
        setEnrolledCourseIds(new Set());
      }
    };
    fetchUserAndEnrollments();
  }, []);

  const fetchCourses = async () => {
    try {
      // Fetch all courses
      const { data: coursesData, error: coursesError } = await supabase
        .from("courses")
        .select("*")
        .order("created_at", { ascending: false });

      if (coursesError) throw coursesError;

      setCourses(coursesData || []);
    } catch (error: any) {
      console.error("Error fetching courses:", error);
      toast.error(t('browseCourses.failedToLoad'));
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async (courseId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate(beginPaymentSignUp(`/course/${courseId}`));
        return;
      }

      setEnrollingCourseId(courseId);
      const { error } = await supabase
        .from("course_enrollments")
        .insert({ course_id: courseId, student_id: user.id });

      if (error) throw error;

      setEnrolledCourseIds(prev => new Set(prev).add(courseId));
      toast.success(t('browseCourses.enrolledSuccess'));
      navigate(`/course/${courseId}`);
    } catch (error: any) {
      console.error("Error enrolling in course:", error);
      toast.error(error.message || t('browseCourses.failedToEnroll'));
    } finally {
      setEnrollingCourseId(null);
    }
  };

  const openPurchase = (course: Course) => {
    if (!userId) {
      navigate(beginPaymentSignUp(`/course/${course.id}`));
      return;
    }
    setPurchaseCourse(course);
    setShowPurchaseDialog(true);
  };

  return (
    <CatalogueLayout title={t('browseCourses.title')} description={t('browseCourses.subtitle')}>
      <div className="flex flex-col gap-4">
        <SearchField
          className="w-full flex-none sm:max-w-md"
          placeholder={t('browseCourses.search', "Search by title or topic")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {categories.length > 2 && (
          <FilterChips label={t('browseCourses.track', "Course track")} options={categories} value={category} onChange={setCategory} />
        )}
      </div>

      <p className="mb-4 mt-7 text-sm text-muted-foreground" aria-live="polite">
        {loading ? t('browseCourses.loadingCourses') : `${visible.length} ${t('browseCourses.coursesCount').toLowerCase()}`}
      </p>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy={loading}>
        {loading ? (
          [1, 2, 3, 4, 5, 6].map((item) => <CourseCardSkeleton key={item} />)
        ) : courses.length === 0 ? (
          <EmptyState className="col-span-full" icon={BookOpen} title={t('browseCourses.noCoursesAvailable')} description={t('browseCourses.checkBackLater')} />
        ) : visible.length === 0 ? (
          <EmptyState
            className="col-span-full"
            icon={SearchX}
            title={t('browseCourses.noMatch', "No courses match")}
            description={t('browseCourses.noMatchBody', "Try a different word, or look at every track.")}
            action={<Button variant="outline" onClick={() => { setQuery(""); setCategory(allTracks); }}>{t('browseCourses.clear', "Clear search and filters")}</Button>}
          />
        ) : (
          visible.map((course) => (
            <CourseCard
              key={course.id}
              headingLevel="h2"
              course={course}
              isEnrolled={enrolledCourseIds.has(course.id)}
              enrolling={enrollingCourseId === course.id}
              // Visitors open the course first; signed-in learners can enrol from here.
              onEnroll={userId && !isPaidCourse(course) ? () => handleEnroll(course.id) : undefined}
              onBuy={() => openPurchase(course)}
            />
          ))
        )}
      </div>

      {purchaseCourse && (
        <PurchaseDialog
          open={showPurchaseDialog}
          onOpenChange={setShowPurchaseDialog}
          type="course"
          item={{
            id: purchaseCourse.id,
            title: purchaseCourse.title,
            price: purchaseCourse.price || 0,
            currency: purchaseCourse.currency || 'RWF',
          }}
        />
      )}
    </CatalogueLayout>
  );
};

export default BrowseCourses;
