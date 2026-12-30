import { z } from "zod";
import { parseQuizOptions, lessonContentTypeSchema } from "@/lib/quizData";
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ArrowRight, ChevronDown, Eye, Layers, Plus, Trash2, Upload } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { ConfirmDialog } from "@/components/shell/ConfirmDialog";
import { EmptyState, Field, PageHeader, PageSkeleton, Panel, TabCount } from "@/components/shell/page";
import { CapstoneEditor } from "@/components/course-editor/CapstoneEditor";
import { CoursePreview } from "@/components/course-editor/CoursePreview";
import { LessonEditor } from "@/components/course-editor/LessonEditor";
import { QuizEditor } from "@/components/course-editor/QuizEditor";
import type { CapstoneProjectForm, Chapter, CourseForm } from "@/components/course-editor/types";
import { plural } from "@/components/CourseCurriculum";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppAuth } from "@/contexts/AuthContext";
import { CourseThumb } from "@/features/learning/CourseThumb";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const steps = ["info", "content", "capstone"] as const;

export default function CreateCourse() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);

  const [courseData, setCourseData] = useState<CourseForm>({
    title: "",
    description: "",
    requirements: "",
    thumbnail_url: "",
    welcome_video_url: "",
    level: "beginner",
    language: "",
  });

  const [chapters, setChapters] = useState<Chapter[]>([]);

  // Thumbnail upload handler
  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please upload an image file (JPG, PNG, WebP).", variant: "destructive" });
      return;
    }

    const MAX_SIZE = 1 * 1024 * 1024; // 1MB
    if (file.size > MAX_SIZE) {
      toast({
        title: "File too large",
        description: "Image must be under 1MB. Please compress your image using a tool like TinyPNG (tinypng.com) or Squoosh (squoosh.app) before uploading.",
        variant: "destructive",
      });
      e.currentTarget.value = "";
      return;
    }

    setUploadingThumbnail(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `thumbnails/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("course-thumbnails")
        .upload(filePath, file, { cacheControl: "3600", upsert: false });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("course-thumbnails")
        .getPublicUrl(filePath);

      setCourseData({ ...courseData, thumbnail_url: publicUrl });
      toast({ title: "Thumbnail uploaded", description: "Course thumbnail has been uploaded successfully." });
    } catch (error) {
      console.error("Thumbnail upload error:", error);
      toast({ title: "Upload failed", description: "Failed to upload thumbnail. Please try again.", variant: "destructive" });
    } finally {
      setUploadingThumbnail(false);
    }
  };
  const [openChapters, setOpenChapters] = useState<Set<number>>(new Set([0]));
  const [capstoneProjects, setCapstoneProjects] = useState<CapstoneProjectForm[]>([{
    title: "",
    description: "",
    instructions: "",
    requirements: [""],
    due_date: "",
    file_url: "",
  }]);

  const updateCapstoneProject = (index: number, updates: Partial<CapstoneProjectForm>) => {
    setCapstoneProjects(prev => prev.map((cp, i) => i === index ? { ...cp, ...updates } : cp));
  };

  const addCapstoneProject = () => {
    setCapstoneProjects(prev => [...prev, { title: "", description: "", instructions: "", requirements: [""], due_date: "", file_url: "" }]);
  };

  const removeCapstoneProject = (index: number) => {
    setCapstoneProjects(prev => prev.filter((_, i) => i !== index));
  };
  const [includeCapstone, setIncludeCapstone] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [openLesson, setOpenLesson] = useState<string | null>(null);
  const { profile } = useAppAuth();
  const role = profile?.role === "admin" ? "admin" : "teacher";

  useEffect(() => {
    const editId = searchParams.get("edit");
    if (editId) {
      setIsEditMode(true);
      setCourseId(editId);
      fetchCourseData(editId);
    }
  }, [searchParams]);

  const fetchCourseData = async (id: string) => {
    try {
      setInitialLoading(true);

      const { data: course, error: courseError } = await supabase
        .from("courses")
        .select("*")
        .eq("id", id)
        .single();

      if (courseError) throw courseError;

      setCourseData({
        title: course.title || "",
        description: course.description || "",
        requirements: course.requirements || "",
        thumbnail_url: course.thumbnail_url || "",
        welcome_video_url: course.welcome_video_url || "",
        level: course.level || "beginner",
        language: course.language || "",
      });

      const { data: chaptersData, error: chaptersError } = await supabase
        .from("course_chapters")
        .select("*")
        .eq("course_id", id)
        .order("order_index");

      if (chaptersError) throw chaptersError;

      const chaptersWithLessons = await Promise.all(
        (chaptersData || []).map(async (chapter) => {
          const { data: lessonsData, error: lessonsError } = await supabase
            .from("course_lessons")
            .select("*")
            .eq("chapter_id", chapter.id)
            .order("order_index");

          if (lessonsError) throw lessonsError;

          const lessonsWithQuiz = await Promise.all(
            (lessonsData || []).map(async (lesson) => {
              if (lesson.content_type === "quiz") {
                const { data: questionsData } = await supabase
                  .from("lesson_quiz_questions")
                  .select("*")
                  .eq("lesson_id", lesson.id)
                  .order("order_index");

                if (questionsData) {
                  return {
                    id: lesson.id,
                    title: lesson.title,
                    description: lesson.description,
                    content_type: lessonContentTypeSchema.parse(lesson.content_type),
                    content_url: lesson.content_url || "",
                    duration: lesson.duration,
                    order_index: lesson.order_index,
                    is_mandatory: lesson.is_mandatory,
                    quiz_questions: questionsData.map(q => ({
                      id: q.id,
                      question_text: q.question_text,
                      options: parseQuizOptions(q.options),
                      correct_answer: q.correct_answer,
                      explanation: q.explanation,
                      points: q.points,
                    })),
                  };
                }
              }
              return {
                id: lesson.id,
                title: lesson.title,
                description: lesson.description,
                content_type: lessonContentTypeSchema.parse(lesson.content_type),
                content_url: lesson.content_url || "",
                file_url: lesson.file_url || "",
                duration: lesson.duration,
                order_index: lesson.order_index,
                is_mandatory: lesson.is_mandatory,
                quiz_questions: [],
              };
            })
          );
          return { id: chapter.id, title: chapter.title, order_index: chapter.order_index, lessons: lessonsWithQuiz };
        })
      );

      setChapters(chaptersWithLessons);
      setOpenChapters(new Set(chaptersWithLessons.map((_, idx) => idx)));

      const { data: capstoneData } = await supabase
        .from("capstone_projects")
        .select("*")
        .eq("course_id", id);

      if (capstoneData && capstoneData.length > 0) {
        setIncludeCapstone(true);
        setCapstoneProjects(capstoneData.map((cp: any) => ({
          id: cp.id,
          title: cp.title || "",
          description: cp.description || "",
          instructions: cp.instructions || "",
          requirements: cp.requirements || [""],
          due_date: cp.due_date || "",
          file_url: cp.file_url || "",
        })));
      }
    } catch (error) {
      console.error("Error fetching course:", error);
      toast({ title: "The course could not be loaded", description: "Refresh the page to try again.", variant: "destructive" });
    } finally {
      setInitialLoading(false);
    }
  };

  const normalizeChapterOrder = (chapterList: Chapter[]) =>
    chapterList.map((chapter, chapterIndex) => ({
      ...chapter,
      order_index: chapterIndex,
      lessons: chapter.lessons.map((lesson, lessonIndex) => ({
        ...lesson,
        order_index: lessonIndex,
      })),
    }));


  // Chapter & Lesson handlers
  const addChapter = () => {
    setChapters(normalizeChapterOrder([...chapters, { title: "", order_index: chapters.length, lessons: [] }]));
    setOpenChapters(new Set([...openChapters, chapters.length]));
  };

  const removeChapter = (chapterIndex: number) => {
    setChapters(normalizeChapterOrder(chapters.filter((_, i) => i !== chapterIndex)));
    setOpenLesson(null);
  };

  const addLesson = (chapterIndex: number) => {
    const newChapters = [...chapters];
    newChapters[chapterIndex].lessons.push({
      title: "",
      description: "",
      content_type: "video",
      content_url: "",
      file_url: "",
      order_index: newChapters[chapterIndex].lessons.length,
      is_mandatory: false,
      quiz_questions: [],
    });
    setChapters(normalizeChapterOrder(newChapters));
    setOpenLesson(`${chapterIndex}-${newChapters[chapterIndex].lessons.length - 1}`);
  };

  const removeLesson = (chapterIndex: number, lessonIndex: number) => {
    const newChapters = [...chapters];
    newChapters[chapterIndex].lessons = newChapters[chapterIndex].lessons.filter((_, i) => i !== lessonIndex);
    setChapters(normalizeChapterOrder(newChapters));
    setOpenLesson(null);
  };

  const updateChapter = (chapterIndex: number, field: string, value: string) => {
    const newChapters = [...chapters];
    newChapters[chapterIndex] = { ...newChapters[chapterIndex], [field]: value };
    setChapters(newChapters);
  };

  const updateLesson = (chapterIndex: number, lessonIndex: number, field: string, value: any) => {
    const newChapters = [...chapters];
    newChapters[chapterIndex].lessons[lessonIndex] = {
      ...newChapters[chapterIndex].lessons[lessonIndex],
      [field]: value
    };
    setChapters(newChapters);
  };

  const toggleChapter = (index: number) => {
    const newOpen = new Set(openChapters);
    if (newOpen.has(index)) newOpen.delete(index);
    else newOpen.add(index);
    setOpenChapters(newOpen);
  };

  // Quiz handlers
  const addQuizQuestion = (chapterIndex: number, lessonIndex: number) => {
    const newChapters = [...chapters];
    const lesson = newChapters[chapterIndex].lessons[lessonIndex];
    if (!lesson.quiz_questions) lesson.quiz_questions = [];
    lesson.quiz_questions.push({
      id: crypto.randomUUID(),
      question_text: "",
      options: [{ id: "a", text: "" }, { id: "b", text: "" }, { id: "c", text: "" }, { id: "d", text: "" }],
      correct_answer: "a",
      explanation: "",
      points: 1,
    });
    setChapters(newChapters);
  };

  const updateQuizQuestion = (chapterIndex: number, lessonIndex: number, questionIndex: number, field: string, value: any) => {
    const newChapters = [...chapters];
    const question = newChapters[chapterIndex].lessons[lessonIndex].quiz_questions![questionIndex];
    if (field === "option") {
      const optionIndex = question.options.findIndex(o => o.id === value.id);
      if (optionIndex !== -1) question.options[optionIndex].text = value.text;
    } else {
      newChapters[chapterIndex].lessons[lessonIndex].quiz_questions![questionIndex] = { ...question, [field]: value };
    }
    setChapters(newChapters);
  };

  const removeQuizQuestion = (chapterIndex: number, lessonIndex: number, questionIndex: number) => {
    const newChapters = [...chapters];
    newChapters[chapterIndex].lessons[lessonIndex].quiz_questions!.splice(questionIndex, 1);
    setChapters(newChapters);
  };

  const syncCourseStructure = async (targetCourseId: string) => {
    const { data: existingChapters, error: existingChaptersError } = await supabase
      .from("course_chapters")
      .select("id, course_lessons(id, content_type, lesson_quiz_questions(id))")
      .eq("course_id", targetCourseId);

    if (existingChaptersError) {
      throw existingChaptersError;
    }

    const existingChapterIds = new Set((existingChapters || []).map((chapter) => chapter.id));
    const existingLessonIds = new Set(
      (existingChapters || []).flatMap((chapter: any) => (chapter.course_lessons || []).map((lesson: any) => lesson.id))
    );
    const existingQuizQuestionIds = new Set(
      (existingChapters || []).flatMap((chapter: any) =>
        (chapter.course_lessons || []).flatMap((lesson: any) =>
          (lesson.lesson_quiz_questions || []).map((question: any) => question.id)
        )
      )
    );

    const retainedChapterIds = new Set<string>();
    const retainedLessonIds = new Set<string>();
    const retainedQuizQuestionIds = new Set<string>();

    for (const chapter of normalizeChapterOrder(chapters)) {
      let chapterRecordId = chapter.id;

      if (chapterRecordId) {
        const { error } = await supabase
          .from("course_chapters")
          .update({
            title: chapter.title,
            order_index: chapter.order_index,
          })
          .eq("id", chapterRecordId);

        if (error) throw error;
      } else {
        const { data: insertedChapter, error } = await supabase
          .from("course_chapters")
          .insert({
            course_id: targetCourseId,
            title: chapter.title,
            order_index: chapter.order_index,
          })
          .select("id")
          .single();

        if (error) throw error;
        chapterRecordId = insertedChapter.id;
      }

      retainedChapterIds.add(chapterRecordId);

      for (const lesson of chapter.lessons) {
        let lessonRecordId = lesson.id;
        const lessonPayload = {
          chapter_id: chapterRecordId,
          title: lesson.title,
          description: lesson.description,
          content_type: lessonContentTypeSchema.parse(lesson.content_type),
          content_url: lesson.content_type === "quiz" ? "" : lesson.content_url,
          file_url: lesson.file_url || null,
          duration: lesson.duration,
          order_index: lesson.order_index,
          is_mandatory: lesson.is_mandatory || false,
        };

        if (lessonRecordId) {
          const { error } = await supabase
            .from("course_lessons")
            .update(lessonPayload)
            .eq("id", lessonRecordId);

          if (error) throw error;
        } else {
          const { data: insertedLesson, error } = await supabase
            .from("course_lessons")
            .insert(lessonPayload)
            .select("id")
            .single();

          if (error) throw error;
          lessonRecordId = insertedLesson.id;
        }

        retainedLessonIds.add(lessonRecordId);

        if (lesson.content_type === "quiz" && lesson.quiz_questions?.length) {
          for (const [questionIndex, question] of lesson.quiz_questions.entries()) {
            const questionPayload = {
              lesson_id: lessonRecordId,
              question_text: question.question_text,
              options: question.options,
              correct_answer: question.correct_answer,
              explanation: question.explanation,
              order_index: questionIndex,
              points: question.points,
            };

            if (existingQuizQuestionIds.has(question.id)) {
              const { error } = await supabase
                .from("lesson_quiz_questions")
                .update(questionPayload)
                .eq("id", question.id);

              if (error) throw error;
            } else {
              const { error } = await supabase
                .from("lesson_quiz_questions")
                .insert({
                  id: question.id,
                  ...questionPayload,
                });

              if (error) throw error;
            }

            retainedQuizQuestionIds.add(question.id);
          }
        } else if (existingLessonIds.has(lessonRecordId)) {
          const { error } = await supabase
            .from("lesson_quiz_questions")
            .delete()
            .eq("lesson_id", lessonRecordId);

          if (error) throw error;
        }
      }
    }

    const chapterIdsToDelete = [...existingChapterIds].filter((id) => !retainedChapterIds.has(id));
    const lessonIdsToDelete = [...existingLessonIds].filter((id) => !retainedLessonIds.has(id));
    const quizQuestionIdsToDelete = [...existingQuizQuestionIds].filter((id) => !retainedQuizQuestionIds.has(id));

    if (quizQuestionIdsToDelete.length > 0) {
      const { error } = await supabase
        .from("lesson_quiz_questions")
        .delete()
        .in("id", quizQuestionIdsToDelete);

      if (error) throw error;
    }

    if (lessonIdsToDelete.length > 0) {
      const { error } = await supabase
        .from("course_lessons")
        .delete()
        .in("id", lessonIdsToDelete);

      if (error) throw error;
    }

    if (chapterIdsToDelete.length > 0) {
      const { error } = await supabase
        .from("course_chapters")
        .delete()
        .in("id", chapterIdsToDelete);

      if (error) throw error;
    }
  };

  const syncCapstoneProject = async (targetCourseId: string) => {
    const validProjects = includeCapstone ? capstoneProjects.filter(cp => cp.title.trim()) : [];

    if (validProjects.length === 0) {
      const { error } = await supabase
        .from("capstone_projects")
        .delete()
        .eq("course_id", targetCourseId);
      if (error) throw error;
      return;
    }

    // Get existing capstone IDs for this course
    const { data: existingCapstones } = await supabase
      .from("capstone_projects")
      .select("id")
      .eq("course_id", targetCourseId);

    const existingIds = new Set((existingCapstones || []).map((c: any) => c.id));
    const keepIds = new Set(validProjects.filter(cp => cp.id).map(cp => cp.id!));

    // Delete removed capstones
    for (const existingId of existingIds) {
      if (!keepIds.has(existingId)) {
        await supabase.from("capstone_projects").delete().eq("id", existingId);
      }
    }

    // Upsert each capstone
    for (const cp of validProjects) {
      const payload = {
        course_id: targetCourseId,
        title: cp.title,
        description: cp.description,
        instructions: cp.instructions,
        requirements: cp.requirements.filter(r => r.trim()),
        due_date: cp.due_date || null,
        file_url: cp.file_url || null,
      };

      if (cp.id) {
        await supabase.from("capstone_projects").update(payload).eq("id", cp.id);
      } else {
        await supabase.from("capstone_projects").insert(payload);
      }
    }
  };


  const handleSubmit = async () => {
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      let course: any;

      if (isEditMode && courseId) {
        const { data: updatedCourse, error: courseError } = await supabase
          .from("courses")
          .update({
            title: courseData.title,
            description: courseData.description,
            requirements: courseData.requirements,
            thumbnail_url: courseData.thumbnail_url,
            welcome_video_url: courseData.welcome_video_url,
            level: z.enum(["beginner", "intermediate", "advanced"]).parse(courseData.level),
            language: courseData.language,
          })
          .eq("id", courseId)
          .select()
          .single();

        if (courseError) throw courseError;
        course = updatedCourse;
      } else {
        const { data: newCourse, error: courseError } = await supabase
          .from("courses")
          .insert({
            title: courseData.title,
            description: courseData.description,
            requirements: courseData.requirements,
            thumbnail_url: courseData.thumbnail_url,
            welcome_video_url: courseData.welcome_video_url,
            level: z.enum(["beginner", "intermediate", "advanced"]).parse(courseData.level),
            language: courseData.language,
            teacher_id: user.id,
          })
          .select()
          .single();

        if (courseError) throw courseError;
        course = newCourse;
      }

      await syncCourseStructure(course.id);
      await syncCapstoneProject(course.id);

      toast({ title: isEditMode ? "Course saved" : "Course created" });

      // Redirect admins back to admin courses, teachers to their dashboard
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      navigate(profile?.role === "admin" ? "/admin/courses" : "/teacher/dashboard");
    } catch (error) {
      console.error("Error:", error);
      toast({ title: "The course could not be saved", description: "Check your connection and try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };


  if (initialLoading) return <AppShell role={role}><PageSkeleton stats={false} /></AppShell>;

  const infoComplete = Boolean(courseData.title && courseData.description && courseData.language);
  const lessonCount = chapters.reduce((sum, chapter) => sum + chapter.lessons.length, 0);
  const saveLabel = loading ? "Saving..." : isEditMode ? "Save changes" : "Create course";
  const setCourse = (field: keyof CourseForm, value: string) => setCourseData({ ...courseData, [field]: value });

  return (
    <AppShell role={role}>
      <PageHeader
        title={isEditMode ? "Edit course" : "New course"}
        description={courseData.title || "Describe the course, build its chapters, then add a final project."}
        className="mb-4"
      />

      <Tabs value={steps[activeStep]} onValueChange={(step) => setActiveStep(steps.indexOf(step as (typeof steps)[number]))}>
        <div className="sticky top-16 z-10 -mx-4 mb-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b bg-background px-4 pt-2 sm:-mx-6 sm:px-6">
          <TabsList variant="line" className="order-last w-auto flex-none border-b-0 max-sm:w-full sm:order-first">
            <TabsTrigger value="info">Details</TabsTrigger>
            <TabsTrigger value="content">Content{lessonCount > 0 && <TabCount>{lessonCount}</TabCount>}</TabsTrigger>
            <TabsTrigger value="capstone">Capstone</TabsTrigger>
          </TabsList>
          <div className="flex gap-2 pb-2 max-sm:w-full">
            <Button type="button" variant="outline" onClick={() => setShowPreview(true)} disabled={!courseData.title}><Eye />Preview</Button>
            <Button type="button" onClick={handleSubmit} disabled={loading} className="max-sm:flex-1">{saveLabel}</Button>
          </div>
        </div>

        <TabsContent value="info">
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <Panel bodyClassName="space-y-6 sm:p-6">
              <Field label="Course title" htmlFor="course-title" required>
                <Input id="course-title" value={courseData.title} onChange={(event) => setCourse("title", event.target.value)} placeholder="e.g. Data Analysis with Python" />
              </Field>
              <Field label="Description" htmlFor="course-description" hint="The first paragraph opens the course page." required>
                <Textarea id="course-description" rows={7} value={courseData.description} onChange={(event) => setCourse("description", event.target.value)} placeholder="What will students be able to do at the end?" />
              </Field>
              <div className="grid gap-6 sm:grid-cols-2">
                <Field label="Level" htmlFor="course-level">
                  <Select value={courseData.level} onValueChange={(level) => setCourse("level", level)}>
                    <SelectTrigger id="course-level"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Language" htmlFor="course-language" required>
                  <Input id="course-language" value={courseData.language} onChange={(event) => setCourse("language", event.target.value)} placeholder="e.g. English" />
                </Field>
              </div>
              <Field label="What students need" htmlFor="course-requirements" hint="One item per line.">
                <Textarea id="course-requirements" rows={4} value={courseData.requirements} onChange={(event) => setCourse("requirements", event.target.value)} placeholder="e.g. A laptop with 8 GB of memory" />
              </Field>
            </Panel>

            <div className="space-y-6">
              <Panel title="Cover image" bodyClassName="space-y-3">
                <CourseThumb src={courseData.thumbnail_url} title={courseData.title} className="aspect-video border" />
                <div className="flex flex-wrap items-center gap-2">
                  <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer focus-within:ring-2 focus-within:ring-ring", uploadingThumbnail && "pointer-events-none opacity-60")}>
                    <Upload />
                    {uploadingThumbnail ? "Uploading..." : courseData.thumbnail_url ? "Replace image" : "Upload image"}
                    <input type="file" accept="image/*" className="sr-only" onChange={handleThumbnailUpload} disabled={uploadingThumbnail} />
                  </label>
                  {courseData.thumbnail_url && <Button type="button" size="sm" variant="ghost" onClick={() => setCourse("thumbnail_url", "")}>Remove</Button>}
                </div>
                <p className="text-meta">
                  JPG, PNG or WebP up to 1 MB. To make a file smaller, use{" "}
                  <a href="https://tinypng.com" target="_blank" rel="noopener noreferrer" className="link">TinyPNG</a> or{" "}
                  <a href="https://squoosh.app" target="_blank" rel="noopener noreferrer" className="link">Squoosh</a>. Without an image, the course gets this DATA+ cover.
                </p>
              </Panel>
              <Panel title="Welcome video">
                <Field label="Video link (optional)" htmlFor="course-video">
                  <Input id="course-video" type="url" value={courseData.welcome_video_url} onChange={(event) => setCourse("welcome_video_url", event.target.value)} placeholder="https://youtube.com/watch?v=..." />
                </Field>
              </Panel>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Button type="button" onClick={() => setActiveStep(1)} disabled={!infoComplete}>Continue to content<ArrowRight /></Button>
            {!infoComplete && <p className="text-meta">Add a title, a description and a language first.</p>}
          </div>
        </TabsContent>

        <TabsContent value="content">
          {chapters.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No chapters yet"
              description="A chapter groups the lessons, quizzes and assignments on one subject."
              action={<Button type="button" onClick={addChapter}><Plus />Add the first chapter</Button>}
            />
          ) : (
            <div className="space-y-4">
              {chapters.map((chapter, chapterIndex) => {
                const isOpen = openChapters.has(chapterIndex);
                const name = chapter.title || `Chapter ${chapterIndex + 1}`;
                const removeButton = (onClick?: () => void) => (
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${name}`} onClick={onClick}><Trash2 /></Button>
                );
                return (
                  <section key={chapterIndex} className="surface overflow-hidden" aria-label={name}>
                    <div className="flex items-center gap-1 pr-2">
                      <button type="button" onClick={() => toggleChapter(chapterIndex)} aria-expanded={isOpen} className="flex min-w-0 flex-1 items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-leaf/50">
                        <span aria-hidden className="tabular w-5 shrink-0 font-display text-lg font-semibold text-eucalyptus">{chapterIndex + 1}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.9375rem] font-semibold leading-6 text-forest">{name}</span>
                          <span className="tabular block text-meta">{plural(chapter.lessons.length, "lesson")}</span>
                        </span>
                        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200", isOpen && "rotate-180")} aria-hidden />
                      </button>
                      {chapter.lessons.length > 0 ? (
                        <ConfirmDialog
                          title={`Remove ${name}?`}
                          description={`Its ${plural(chapter.lessons.length, "lesson")} will be deleted when you save the course.`}
                          confirmLabel="Remove chapter"
                          onConfirm={() => removeChapter(chapterIndex)}
                        >
                          {removeButton()}
                        </ConfirmDialog>
                      ) : removeButton(() => removeChapter(chapterIndex))}
                    </div>

                    {isOpen && (
                      <div className="border-t">
                        <Field label="Chapter title" htmlFor={`chapter-${chapterIndex}`} className="p-5" required>
                          <Input id={`chapter-${chapterIndex}`} value={chapter.title} onChange={(event) => updateChapter(chapterIndex, "title", event.target.value)} placeholder="e.g. Cleaning real data" />
                        </Field>
                        {chapter.lessons.length > 0 && (
                          <ul className="divide-y border-t">
                            {chapter.lessons.map((lesson, lessonIndex) => {
                              const key = `${chapterIndex}-${lessonIndex}`;
                              return (
                                <LessonEditor
                                  key={lessonIndex}
                                  id={`lesson-${key}`}
                                  lesson={lesson}
                                  number={lessonIndex + 1}
                                  courseId={courseId || undefined}
                                  uploadKey={`temp-${key}`}
                                  open={openLesson === key}
                                  onToggle={() => setOpenLesson(openLesson === key ? null : key)}
                                  onChange={(field, value) => updateLesson(chapterIndex, lessonIndex, field, value)}
                                  onRemove={() => removeLesson(chapterIndex, lessonIndex)}
                                >
                                  {lesson.content_type === "quiz" && (
                                    <QuizEditor
                                      id={`quiz-${key}`}
                                      questions={lesson.quiz_questions || []}
                                      mandatory={lesson.is_mandatory || false}
                                      onMandatoryChange={(mandatory) => updateLesson(chapterIndex, lessonIndex, "is_mandatory", mandatory)}
                                      onAdd={() => addQuizQuestion(chapterIndex, lessonIndex)}
                                      onUpdate={(question, field, value) => updateQuizQuestion(chapterIndex, lessonIndex, question, field, value)}
                                      onRemove={(question) => removeQuizQuestion(chapterIndex, lessonIndex, question)}
                                    />
                                  )}
                                </LessonEditor>
                              );
                            })}
                          </ul>
                        )}
                        <div className="border-t px-5 py-3">
                          <Button type="button" size="sm" variant="ghost" className="-ml-2" onClick={() => addLesson(chapterIndex)}><Plus />Add a lesson</Button>
                        </div>
                      </div>
                    )}
                  </section>
                );
              })}
              <Button type="button" variant="outline" onClick={addChapter}><Plus />Add a chapter</Button>
            </div>
          )}
          <div className="mt-8 flex gap-3">
            <Button type="button" variant="outline" onClick={() => setActiveStep(0)}>Back</Button>
            <Button type="button" onClick={() => setActiveStep(2)}>Continue to capstone<ArrowRight /></Button>
          </div>
        </TabsContent>

        <TabsContent value="capstone">
          <label className="surface mb-6 flex cursor-pointer items-start gap-4 px-5 py-4">
            <Switch checked={includeCapstone} onCheckedChange={setIncludeCapstone} className="mt-0.5" />
            <span>
              <span className="block text-sm font-semibold leading-6 text-forest">End the course with a capstone project</span>
              <span className="block text-sm leading-6 text-muted-foreground">Students submit it after the lessons, and you grade it.</span>
            </span>
          </label>
          {includeCapstone && (
            <div className="space-y-6">
              {capstoneProjects.map((project, index) => (
                <CapstoneEditor
                  key={index}
                  project={project}
                  index={index}
                  total={capstoneProjects.length}
                  courseId={courseId || undefined}
                  onChange={(updates) => updateCapstoneProject(index, updates)}
                  onRemove={() => removeCapstoneProject(index)}
                />
              ))}
              <Button type="button" variant="outline" onClick={addCapstoneProject}><Plus />Add another project</Button>
            </div>
          )}
          <div className="mt-8 flex gap-3">
            <Button type="button" variant="outline" onClick={() => setActiveStep(1)}>Back</Button>
            <Button type="button" onClick={handleSubmit} disabled={loading}>{saveLabel}</Button>
          </div>
        </TabsContent>
      </Tabs>

      <CoursePreview
        open={showPreview}
        onOpenChange={setShowPreview}
        course={courseData}
        chapters={chapters}
        capstones={includeCapstone ? capstoneProjects.filter((project) => project.title) : []}
      />
    </AppShell>
  );
}
