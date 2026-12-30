import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, Award, BookOpen, ChartNoAxesColumnIncreasing, Check, ClipboardList, Clock, FileText, Globe, GraduationCap, ListChecks, Lock, PlayCircle, type LucideIcon,
} from "lucide-react";
import { CourseCurriculum, formatDuration, plural } from "@/components/CourseCurriculum";
import { CourseContentPlayer } from "@/components/CourseContentPlayer";
import { VideoLesson } from "@/features/learning/VideoLesson";
import { CourseThumb } from "@/features/learning/CourseThumb";
import { CourseFrame } from "@/components/site/CatalogueLayout";
import { EmptyState, Panel, Person, SectionHeader, SkeletonBlock } from "@/components/shell/page";
import { formatPrice } from "@/services/paymentService";
import { CapstoneSubmission } from "@/components/CapstoneSubmission";
import { useToast } from "@/hooks/use-toast";
import { PurchaseDialog } from "@/components/PurchaseDialog";
import { ScholarshipApplyDialog } from "@/components/ScholarshipApplyDialog";
import { EarlyBirdCountdown } from "@/components/EarlyBirdCountdown";
import { beginPaymentSignUp, clearPaymentReturn } from "@/lib/coursePaymentReturn";
import { useAppAuth } from "@/contexts/AuthContext";
import { resolveEarlyBirdPricing, type EarlyBirdState } from "@/lib/earlyBirdPricing";

interface Teacher {
  full_name: string;
  avatar_url?: string;
  email: string;
}

interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail_url?: string;
  teacher_id: string;
  welcome_video_url?: string;
  category?: string | null;
  level?: string;
  language?: string;
  requirements?: string;
  price?: number;
  is_free?: boolean;
  currency?: string;
  scholarship_open?: boolean;
  scholarship_slots_max?: number | null;
  scholarship_slots_used?: number;
  early_bird_price?: number | null;
  early_bird_start?: string | null;
  early_bird_end?: string | null;
  early_bird_max_seats?: number | null;
  early_bird_seats_used?: number;
}

interface Lesson {
  id: string;
  title: string;
  description?: string;
  content_type: string;
  content_url: string;
  file_url?: string;
  duration?: number;
  order_index: number;
  is_completed?: boolean;
  is_preview?: boolean;
}

interface Chapter {
  id: string;
  title: string;
  order_index: number;
  lessons: Lesson[];
  total_duration?: number;
  is_preview?: boolean;
}

interface CapstoneProject {
  id: string;
  title: string;
  description: string;
  instructions: string;
  requirements: string[];
  due_date: string | null;
  file_url?: string | null;
}

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const capstoneSectionId = "course-capstone";

  const [course, setCourse] = useState<Course | null>(null);
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [currentLessonId, setCurrentLessonId] = useState<string | null>(null);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const { user: authUser, profile: authProfile } = useAppAuth();
  const [capstoneProjects, setCapstoneProjects] = useState<CapstoneProject[]>([]);
  const [isWelcomeSelected, setIsWelcomeSelected] = useState(false);
  const [accessResult, setAccessResult] = useState<{ courseId: string; userId: string | null; allowed: boolean } | null>(null);
  const hasAccess = accessResult?.courseId === id && accessResult?.userId === (authUser?.id || null)
    ? accessResult.allowed : null;
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const [showScholarshipDialog, setShowScholarshipDialog] = useState(false);
  const [displayPrice, setDisplayPrice] = useState<number | null>(null);
  const [displayCurrency, setDisplayCurrency] = useState("RWF");
  const [earlyBird, setEarlyBird] = useState<EarlyBirdState | null>(null);
  const [instalmentAvailable, setInstalmentAvailable] = useState(false);
  const [instalmentDepositPercent, setInstalmentDepositPercent] = useState(50);
  const [cohortCheckoutId, setCohortCheckoutId] = useState<string | null>(null);
  const [hasAutoOpenedPaymentStep, setHasAutoOpenedPaymentStep] = useState(false);
  const [searchParams] = useSearchParams();

  // Check if user is a student (not teacher/admin)
  const isStudent = userRole === 'student';

  // An enrolled learner belongs in the learning room, not on the sales page.
  useEffect(() => {
    if (!id || !authUser?.id || authProfile?.role !== "student") return;
    if (searchParams.get("view") === "overview" || searchParams.get("paymentStep")) return;
    let active = true;
    void supabase.from("course_enrollments").select("id").eq("student_id", authUser.id).eq("course_id", id).maybeSingle()
      .then(({ data }) => { if (active && data) navigate(`/learn/${id}`, { replace: true }); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, authUser?.id, authProfile?.role]);

  useEffect(() => {
    setUserId(authUser?.id || null);
    setUserRole(authProfile?.role || null);
  }, [authUser?.id, authProfile?.role]);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        // Fetch user role
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();
        if (profile) setUserRole(profile.role);
      }

      await Promise.all([
        fetchCourse(),
        fetchChapters(),
        fetchCapstone(),
      ]);

      setLoading(false);
    };

    init();
  }, [id]);

  // Separate effect: check access whenever course data changes
  useEffect(() => {
    let active = true;
    const setHasAccess = (allowed: boolean) => {
      if (active && course) setAccessResult({ courseId: course.id, userId: authUser?.id || null, allowed });
    };
    const checkAccess = async () => {
      if (!course || course.id !== id) return;

      // Free courses = everyone has access
      if (course.is_free !== false) {
        setHasAccess(true);
        return;
      }

      // Paid course — check if user is logged in
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setHasAccess(false);
        return;
      }

      // Check enrollment
      const { data: enrollment } = await supabase
        .from('course_enrollments')
        .select('id')
        .eq('student_id', user.id)
        .eq('course_id', course.id)
        .maybeSingle();

      if (enrollment) {
        setHasAccess(true);
        return;
      }

      // Check if admin or course teacher
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role === 'admin') {
        setHasAccess(true);
        return;
      }

      if (course.teacher_id === user.id) {
        setHasAccess(true);
        return;
      }

      // No access
      setHasAccess(false);
    };

    checkAccess();
    return () => { active = false; };
  }, [id, course?.id, course?.is_free, authUser?.id, authProfile?.role]);

  const fetchCourse = async () => {
    if (!id) return;

    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      console.error("Error fetching course:", error);
      toast({ title: "Error", description: "Failed to load course", variant: "destructive" });
      return;
    }

    setCourse(data);
    setDisplayPrice(data.price ?? 0);
    setDisplayCurrency(data.currency || "RWF");

    const earlyBirdState = resolveEarlyBirdPricing(data);
    setEarlyBird(earlyBirdState);
    if (earlyBirdState) {
      setDisplayPrice(earlyBirdState.price);
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (user && data.price != null && !data.is_free) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("pricing_tier")
        .eq("id", user.id)
        .maybeSingle();

      const tier = profile?.pricing_tier || "standard";
      if (tier !== "standard" && !earlyBirdState) {
        const { data: tierPrice } = await supabase
          .from("course_price_tiers")
          .select("price, currency")
          .eq("course_id", id)
          .eq("tier_code", tier)
          .eq("is_active", true)
          .maybeSingle();

        if (tierPrice) {
          setDisplayPrice(Number(tierPrice.price));
          setDisplayCurrency(tierPrice.currency || data.currency || "RWF");
        }
      }

      const { data: instalmentPlan } = await supabase
        .from("course_instalment_plans")
        .select("id, deposit_percent")
        .eq("course_id", id)
        .eq("is_active", true)
        .maybeSingle();
      setInstalmentAvailable(!!instalmentPlan);
      if (instalmentPlan?.deposit_percent != null) {
        setInstalmentDepositPercent(Number(instalmentPlan.deposit_percent));
      }
    } else {
      setInstalmentAvailable(false);
    }

    const cohortParam = searchParams.get("cohort");
    if (cohortParam) {
      const { data: cohort } = await supabase
        .from("cohorts")
        .select("id, price, currency, requires_payment, course_id, instalment_enabled, instalment_deposit_percent")
        .eq("id", cohortParam)
        .maybeSingle();

      if (cohort?.requires_payment && cohort.course_id === id && cohort.price != null) {
        setCohortCheckoutId(cohort.id);
        setDisplayPrice(Number(cohort.price));
        setDisplayCurrency(cohort.currency || data.currency || "RWF");
        setEarlyBird(null);
        if (cohort.instalment_enabled) {
          setInstalmentAvailable(true);
          if (cohort.instalment_deposit_percent != null) {
            setInstalmentDepositPercent(Number(cohort.instalment_deposit_percent));
          }
        }
      } else {
        setCohortCheckoutId(null);
      }
    } else {
      setCohortCheckoutId(null);
    }

    // Fetch teacher info
    const { data: teacherData } = await supabase
      .from("profiles")
      .select("full_name, avatar_url, email")
      .eq("id", data.teacher_id)
      .single();

    if (teacherData) setTeacher(teacherData);
  };

  const fetchChapters = async () => {
    if (!id) return;

    // OPTIMIZED: Single query to get chapters with lessons using join
    const { data: chaptersData, error: chaptersError } = await supabase
      .from("course_chapters")
      .select(`
        id,
        title,
        order_index,
        is_preview,
        course_lessons (
          id,
          title,
          description,
          content_type,
          content_url,
          file_url,
          duration,
          order_index,
          is_preview
        )
      `)
      .eq("course_id", id)
      .order("order_index");

    if (chaptersError) {
      console.error("Error fetching chapters:", chaptersError);
      return;
    }

    // Get all lesson IDs for progress query
    const allLessonIds = (chaptersData || []).flatMap(ch =>
      (ch.course_lessons || []).map(l => l.id)
    );

    // OPTIMIZED: Single query for ALL lesson progress instead of N queries
    let progressMap = new Map<string, boolean>();
    const progressUserId = userId || authUser?.id || (await supabase.auth.getUser()).data.user?.id;
    if (progressUserId && allLessonIds.length > 0) {
      const { data: progressData } = await supabase
        .from("student_lesson_progress")
        .select("lesson_id, is_completed")
        .eq("student_id", progressUserId)
        .in("lesson_id", allLessonIds);

      if (progressData) {
        progressData.forEach(p => progressMap.set(p.lesson_id, p.is_completed));
      }
    }

    // Map chapters with lessons and progress
    const chaptersWithLessons = (chaptersData || []).map(chapter => {
      const lessons = (chapter.course_lessons || [])
        .sort((a, b) => a.order_index - b.order_index)
        .map(lesson => ({
          ...lesson,
          is_completed: progressMap.get(lesson.id) || false,
        }));

      const totalDuration = lessons.reduce((sum, l) => sum + (l.duration || 0), 0);

      return {
        id: chapter.id,
        title: chapter.title,
        order_index: chapter.order_index,
        is_preview: chapter.is_preview || false,
        lessons,
        total_duration: totalDuration,
      };
    });

    setChapters(chaptersWithLessons);

    // Open the first lesson, or keep the open one when progress is refreshed.
    const allLessons: Lesson[] = chaptersWithLessons.flatMap((chapter) => chapter.lessons);
    if (allLessons.length > 0) {
      const openLesson = (id?: string | null) => allLessons.find((lesson) => lesson.id === id) || allLessons[0];
      setCurrentLessonId((current) => openLesson(current).id);
      setCurrentLesson((current) => openLesson(current?.id));
    }
  };

  const getCounts = () => {
    let videos = 0, reading = 0, quizzes = 0, assignments = 0;
    chapters.forEach((ch) => {
      ch.lessons.forEach((l) => {
        switch (l.content_type) {
          case "video":
            videos++;
            break;
          case "pdf":
          case "document":
          case "url":
            reading++;
            break;
          case "quiz":
            quizzes++;
            break;
          case "assignment":
            assignments++;
            break;
        }
      });
    });
    return { videos, reading, quizzes, assignments };
  };

  const fetchCapstone = async () => {
    if (!id) return;

    const { data } = await supabase
      .from("capstone_projects")
      .select("*")
      .eq("course_id", id);

    if (data && data.length > 0) setCapstoneProjects(data);
  };

  const isPaidCourse = course ? !(course.is_free ?? true) : false;
  const scholarshipAvailable =
    course?.scholarship_open &&
    (course.scholarship_slots_max == null ||
      (course.scholarship_slots_used ?? 0) < course.scholarship_slots_max);

  const currency = displayCurrency || course?.currency || "RWF";
  const amountDue = displayPrice ?? course?.price;

  const purchaseActions = (
    <div className="space-y-2.5">
      <Button size="lg" className="w-full" onClick={() => void handlePurchaseClick()}>Buy this course</Button>
      {scholarshipAvailable && (
        <Button size="lg" variant="outline" className="w-full" onClick={() => setShowScholarshipDialog(true)}>Apply for a scholarship</Button>
      )}
    </div>
  );

  async function handlePurchaseClick() {
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      setShowPurchaseDialog(true);
      return;
    }

    toast({ title: "Please create an account or sign in to continue" });
    navigate(beginPaymentSignUp(window.location.pathname + window.location.search + window.location.hash));
  }

  useEffect(() => {
    if (!userId || !course || course.id !== id || hasAccess === null || hasAutoOpenedPaymentStep) return;
    if (searchParams.get("paymentStep") !== "payment") return;
    if (hasAccess === false) setShowPurchaseDialog(true);
    setHasAutoOpenedPaymentStep(true);
    clearPaymentReturn();
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("paymentStep");
    navigate({ pathname: window.location.pathname, search: nextParams.toString(), hash: window.location.hash }, { replace: true });
  }, [id, userId, course, hasAccess, hasAutoOpenedPaymentStep, searchParams, navigate]);

  useEffect(() => {
    setHasAutoOpenedPaymentStep(false);
  }, [id]);

  const canManageCapstone = Boolean(capstoneProjects.length > 0 && userId && isStudent);
  const capstoneLocked = Boolean(capstoneProjects.length > 0 && isPaidCourse && hasAccess === false);

  // Helper: check if a specific lesson is locked
  const isLessonLocked = (lessonId: string): boolean => {
    if (!isPaidCourse || hasAccess) return false;
    for (const ch of chapters) {
      const lesson = ch.lessons.find(l => l.id === lessonId);
      if (lesson) {
        return !(ch.is_preview || lesson.is_preview);
      }
    }
    return true; // not found = locked by default
  };

  // Check if the currently selected lesson is locked
  const currentLessonLocked = currentLessonId ? isLessonLocked(currentLessonId) : false;

  const scrollToCapstone = () => {
    const section = document.getElementById(capstoneSectionId);
    if (!section) return;
    section.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const scrollToLearningContent = () => {
    const section = document.getElementById("course-learning-content");
    if (!section) return;
    section.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const getFirstLesson = () => {
    for (const chapter of chapters) {
      if (chapter.lessons.length > 0) {
        return chapter.lessons[0];
      }
    }
    return null;
  };

  const handleLessonClick = async (lessonId: string) => {
    setIsWelcomeSelected(false);

    // Find lesson and its parent chapter
    let parentChapter: Chapter | undefined;
    let lesson: Lesson | undefined;
    for (const ch of chapters) {
      const found = ch.lessons.find((l) => l.id === lessonId);
      if (found) {
        lesson = found;
        parentChapter = ch;
        break;
      }
    }

    if (!lesson) return;

    // Check if lesson is locked
    if (isPaidCourse && !hasAccess) {
      const isPreviewContent = parentChapter?.is_preview || lesson.is_preview;
      if (!isPreviewContent) {
        toast({ title: "Content Locked", description: "Purchase this course to access this content", variant: "destructive" });
        setShowPurchaseDialog(true);
        return;
      }
    }

    if (lesson.content_type === "quiz") {
      // Teachers can view quiz but not take it
      if (userId && !isStudent) {
        toast({ title: "Preview Mode", description: "Teachers can view quiz questions but cannot submit answers" });
      }
      setCurrentLessonId(lessonId);
      setCurrentLesson(lesson);
      scrollToLearningContent();
    } else {
      const isUrlDoc =
        (lesson.content_type === "pdf" || lesson.content_type === "document" || lesson.content_type === "assignment") &&
        !!lesson.content_url && !lesson.file_url;
      if (lesson.content_type === "url" || isUrlDoc) {
        if (lesson.content_url) {
          window.open(lesson.content_url, "_blank");
        }
        // Only track progress for students
        if (userId && isStudent) {
          try {
            await supabase.from("student_lesson_progress").upsert(
              {
                student_id: userId,
                lesson_id: lesson.id,
                is_completed: true,
                completed_at: new Date().toISOString(),
              },
              { onConflict: "student_id,lesson_id" }
            );
            await fetchChapters();
            toast({ title: "Opened in new tab", description: "Marked as completed" });
          } catch (e) {
            console.error("Error marking URL lesson complete", e);
          }
        } else if (!isStudent) {
          toast({ title: "Opened in new tab", description: "Preview mode - progress not tracked" });
        }
        return;
      }
      setCurrentLessonId(lessonId);
      setCurrentLesson(lesson);
      scrollToLearningContent();
    }
  };

  const handleStartLearning = () => {
    if (isStudent && id) {
      navigate(`/learn/${id}`);
      return;
    }
    const firstLesson = getFirstLesson();
    if (!firstLesson) {
      toast({
        title: "No lessons yet",
        description: "This course curriculum is still being set up.",
        variant: "destructive",
      });
      return;
    }

    scrollToLearningContent();
    if (currentLessonId !== firstLesson.id || isWelcomeSelected || !currentLesson) {
      handleLessonClick(firstLesson.id);
    }
  };

  const handleQuizComplete = async () => {
    await fetchChapters(); // Refresh to update progress
    toast({ title: "Quiz passed", description: "Your score has been saved." });
  };

  const handleLessonComplete = async () => {
    await fetchChapters(); // Refresh progress
  };

  const selectWelcome = () => {
    setCurrentLesson(null);
    setCurrentLessonId(null);
    setIsWelcomeSelected(true);
    scrollToLearningContent();
  };

  if (loading) {
    return (
      <CourseFrame>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_21rem]" aria-busy="true">
          <div>
            <SkeletonBlock className="mb-5 h-12 w-4/5" />
            <SkeletonBlock className="mb-10 h-20" />
            <SkeletonBlock className="h-80 rounded-xl" />
          </div>
          <SkeletonBlock className="h-96 rounded-xl" />
        </div>
      </CourseFrame>
    );
  }

  if (!course) {
    return (
      <CourseFrame>
        <EmptyState
          icon={BookOpen}
          title="This course is not available"
          description="It may have been moved or unpublished."
          action={<Button asChild><Link to="/courses">See all courses</Link></Button>}
        />
      </CourseFrame>
    );
  }

  const learningOutcomes: string[] = Array.isArray((course as { learning_outcomes?: unknown }).learning_outcomes)
    ? ((course as { learning_outcomes?: string[] }).learning_outcomes || []).filter(Boolean)
    : [];
  const requirements = course.requirements?.split("\n").map((item) => item.trim()).filter(Boolean) || [];
  const [lead, ...about] = (course.description || "").split(/\n+/).map((item) => item.trim()).filter(Boolean);
  const counts = getCounts();
  const totalDuration = chapters.reduce((total, chapter) => total + (chapter.total_duration || 0), 0);
  const hasProgress = chapters.some((chapter) => chapter.lessons.some((lesson) => lesson.is_completed));
  const mustBuy = isPaidCourse && !hasAccess;

  const includes = [
    { icon: PlayCircle, count: counts.videos, label: plural(counts.videos, "video lesson") },
    { icon: FileText, count: counts.reading, label: plural(counts.reading, "reading") },
    { icon: ListChecks, count: counts.quizzes, label: counts.quizzes === 1 ? "1 quiz" : `${counts.quizzes} quizzes` },
    { icon: ClipboardList, count: counts.assignments, label: plural(counts.assignments, "assignment") },
    { icon: GraduationCap, count: capstoneProjects.length, label: "Capstone project" },
    { icon: Award, count: 1, label: "Certificate of completion" },
  ].filter((item) => item.count > 0);

  return (
    <CourseFrame>
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr]">
        <header>
          <Button variant="ghost" size="sm" className="-ml-3 mb-5 text-slate-green" onClick={() => navigate(-1)}>
            <ArrowLeft />
            Back to courses
          </Button>
          <h1 className="text-heading max-w-3xl text-balance">{course.title}</h1>
          {lead && <p className="text-lead mt-5 max-w-2xl">{lead}</p>}

          <ul className="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-sm font-medium text-slate-green">
            {course.level && <Fact icon={ChartNoAxesColumnIncreasing}>{course.level.charAt(0).toUpperCase() + course.level.slice(1)}</Fact>}
            {totalDuration > 0 && <Fact icon={Clock}>{formatDuration(totalDuration)}</Fact>}
            {course.language && <Fact icon={Globe}>{course.language}</Fact>}
          </ul>
          {teacher && (
            <div className="mt-8 border-t pt-6">
              <Person name={teacher.full_name} src={teacher.avatar_url} detail="Your teacher" size="md" />
            </div>
          )}
        </header>

        <aside className="lg:row-span-2">
          <div className="space-y-4 lg:sticky lg:top-24">
            <div className="surface overflow-hidden">
              <div className="relative">
                <CourseThumb src={course.thumbnail_url} title={course.title} category={course.category} eager className="aspect-video rounded-none border-b" />
                {course.welcome_video_url && (
                  <button
                    type="button"
                    onClick={selectWelcome}
                    className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-lg bg-lime px-3 py-2 text-sm font-semibold text-forest transition-colors hover:bg-lime-hover"
                  >
                    <PlayCircle className="h-4 w-4" aria-hidden />
                    Watch the introduction
                  </button>
                )}
              </div>
              <div className="p-5">
                {isPaidCourse ? (
                  amountDue != null && (
                    <p className="tabular flex flex-wrap items-baseline gap-x-3">
                      <span className="font-display text-[1.75rem] font-semibold leading-9 tracking-[-0.025em] text-forest">{formatPrice(amountDue, currency)}</span>
                      {earlyBird?.active && (
                        <s className="text-sm text-muted-foreground"><span className="sr-only">Usual price </span>{formatPrice(earlyBird.regularPrice, currency)}</s>
                      )}
                    </p>
                  )
                ) : (
                  <p className="font-display text-[1.75rem] font-semibold leading-9 tracking-[-0.025em] text-forest">Free</p>
                )}
                {earlyBird?.active && mustBuy && (
                  <EarlyBirdCountdown endsAt={earlyBird.endsAt} seatsLeft={earlyBird.seatsLeft} className="mt-4" />
                )}
                <div className="mt-5">
                  {isPaidCourse && hasAccess === null ? (
                    <SkeletonBlock className="h-12" />
                  ) : mustBuy ? purchaseActions : (
                    <Button size="lg" className="w-full" onClick={handleStartLearning}>
                      {hasProgress ? "Continue learning" : isStudent ? "Start learning" : "Open the first lesson"}
                    </Button>
                  )}
                </div>
                <h2 className="mt-6 text-sm font-semibold text-forest">This course includes</h2>
                <ul className="mt-3 space-y-2.5 text-sm text-slate-green">
                  {includes.map(({ icon: Icon, label }) => (
                    <li key={label} className="flex items-center gap-3"><Icon className="h-[1.125rem] w-[1.125rem] shrink-0 text-eucalyptus" aria-hidden />{label}</li>
                  ))}
                </ul>
              </div>
            </div>

            {isStudent && (counts.assignments > 0 || canManageCapstone) && (
              <Panel title="Your work" bodyClassName="space-y-2.5 pt-3">
                {counts.assignments > 0 && (
                  <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/student/assignments")}><ClipboardList />Submit an assignment</Button>
                )}
                {canManageCapstone && (
                  <Button variant="outline" className="w-full justify-start" onClick={() => (capstoneLocked ? setShowPurchaseDialog(true) : scrollToCapstone())}>
                    {capstoneLocked ? <Lock /> : <GraduationCap />}
                    {capstoneLocked ? "Unlock the capstone" : "Open the capstone"}
                  </Button>
                )}
              </Panel>
            )}
          </div>
        </aside>

        <div className="min-w-0 space-y-12">
          {learningOutcomes.length > 0 && (
            <section aria-labelledby="course-outcomes">
              <h2 id="course-outcomes" className="text-section-title mb-4">What you will learn</h2>
              <ul className="surface grid gap-x-8 gap-y-3.5 p-5 sm:grid-cols-2 sm:p-6">
                {learningOutcomes.map((item) => (
                  <li key={item} className="flex gap-3 text-[0.9375rem] leading-6 text-foreground/90">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(currentLesson || (isWelcomeSelected && course.welcome_video_url)) && (
            <section id="course-learning-content" aria-labelledby="course-lesson" className="scroll-mt-24">
              <SectionHeader
                id="course-lesson"
                title={isWelcomeSelected ? "Welcome" : mustBuy ? "Try a lesson" : "Lesson"}
                description={mustBuy && !currentLessonLocked && !isWelcomeSelected ? "Open any lesson marked as a free preview below." : undefined}
              />
              <div className="surface p-5 sm:p-6">
                {isWelcomeSelected && course.welcome_video_url ? (
                  <VideoLesson url={course.welcome_video_url} title="Welcome video" />
                ) : currentLessonLocked ? (
                  <EmptyState
                    bare
                    icon={Lock}
                    title="This lesson is part of the full course"
                    description="Buy the course to open every chapter and lesson."
                    action={<Button onClick={() => void handlePurchaseClick()}>Buy this course</Button>}
                    className="py-8"
                  />
                ) : currentLesson && (
                  <CourseContentPlayer
                    lesson={currentLesson}
                    studentId={userId || undefined}
                    onComplete={handleLessonComplete}
                    onQuizPassed={handleQuizComplete}
                    isPreviewMode={!isStudent}
                  />
                )}
              </div>
            </section>
          )}

          <CourseCurriculum
            chapters={chapters}
            currentLessonId={currentLessonId || undefined}
            onLessonClick={handleLessonClick}
            welcomeVideoUrl={course.welcome_video_url}
            onSelectWelcome={selectWelcome}
            isWelcomeSelected={isWelcomeSelected}
            isPaidCourse={isPaidCourse}
            hasAccess={hasAccess ?? false}
            showProgress={isStudent && !mustBuy}
          />

          <section aria-labelledby="course-requirements">
            <h2 id="course-requirements" className="text-section-title mb-3">What you need</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-[0.9375rem] leading-7 text-foreground/90 marker:text-eucalyptus">
              {(requirements.length > 0 ? requirements : defaultRequirements).map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>

          {about.length > 0 && (
            <section aria-labelledby="course-about">
              <h2 id="course-about" className="text-section-title">About this course</h2>
              <div className="prose-brand max-w-[68ch]">{about.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
            </section>
          )}

          {canManageCapstone && userId && (
            <section id={capstoneSectionId} aria-label="Capstone project" className="scroll-mt-24 space-y-8">
              {capstoneLocked ? (
                <EmptyState
                  icon={GraduationCap}
                  title="The capstone opens with the full course"
                  description="Buy the course to read the brief and submit your project."
                  action={<Button onClick={() => void handlePurchaseClick()}>Buy this course</Button>}
                />
              ) : capstoneProjects.map((project) => (
                <div key={project.id}>
                  <SectionHeader title={project.title} />
                  <CapstoneSubmission capstoneProject={project} studentId={userId} />
                </div>
              ))}
            </section>
          )}
        </div>
      </div>

      {showPurchaseDialog && (
        <PurchaseDialog
          open={showPurchaseDialog}
          onOpenChange={(val) => { if (!val) setShowPurchaseDialog(false); }}
          type="course"
          item={{
            id: course.id,
            title: course.title,
            price: (displayPrice ?? course.price) || 0,
            currency,
          }}
          onSuccess={() => {
            setAccessResult({ courseId: course.id, userId: authUser?.id || null, allowed: true });
            setShowPurchaseDialog(false);
            toast({ title: "Payment received", description: "You now have full access to this course." });
          }}
          earlyBird={earlyBird}
          instalmentAvailable={instalmentAvailable}
          cohortId={cohortCheckoutId || undefined}
          fullPrice={displayPrice ?? course.price ?? 0}
          depositPercent={instalmentDepositPercent}
        />
      )}

      <ScholarshipApplyDialog
        open={showScholarshipDialog}
        onOpenChange={setShowScholarshipDialog}
        courseId={course.id}
        courseTitle={course.title}
      />
    </CourseFrame>
  );
}

const defaultRequirements = ["Basic computer skills", "Willingness to learn", "Internet connection"];

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return <li className="flex items-center gap-2"><Icon className="h-[1.125rem] w-[1.125rem] text-eucalyptus" aria-hidden />{children}</li>;
}
