-- =====================================================================
-- Fix the admin "Student progress" page
--
-- 20250208000000_admin_dashboard_stats.sql rewrote this function against
-- tables and columns that do not exist (lessons, lesson_progress,
-- course_enrollments.created_at), so every call failed. This version
-- returns the same columns from the real tables: course_chapters,
-- course_lessons and student_lesson_progress.
--
-- It only reads data. Safe to run more than once. The function is dropped
-- first because an older copy may return a different set of columns.
-- =====================================================================
DROP FUNCTION IF EXISTS public.get_all_student_progress();

CREATE FUNCTION public.get_all_student_progress()
RETURNS TABLE (
  student_id uuid,
  student_name text,
  student_email text,
  student_phone text,
  course_id uuid,
  course_title text,
  teacher_name text,
  enrolled_at timestamptz,
  total_lessons bigint,
  completed_lessons bigint,
  progress_percentage integer,
  last_activity timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied. Admin privileges required.' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH lesson_totals AS (
    SELECT ch.course_id AS for_course, count(*) AS lessons
    FROM public.course_chapters ch
    JOIN public.course_lessons cl ON cl.chapter_id = ch.id
    GROUP BY ch.course_id
  ),
  student_totals AS (
    SELECT slp.student_id AS for_student,
           ch.course_id AS for_course,
           count(*) FILTER (WHERE slp.is_completed) AS completed,
           max(greatest(slp.started_at, slp.completed_at)) AS last_seen
    FROM public.student_lesson_progress slp
    JOIN public.course_lessons cl ON cl.id = slp.lesson_id
    JOIN public.course_chapters ch ON ch.id = cl.chapter_id
    GROUP BY slp.student_id, ch.course_id
  )
  SELECT p.id,
         p.full_name::text,
         p.email::text,
         p.phone::text,
         c.id,
         c.title::text,
         t.full_name::text,
         ce.enrolled_at,
         coalesce(lt.lessons, 0),
         coalesce(st.completed, 0),
         CASE WHEN coalesce(lt.lessons, 0) = 0 THEN 0
              ELSE round(coalesce(st.completed, 0) * 100.0 / lt.lessons)::integer
         END,
         st.last_seen
  FROM public.course_enrollments ce
  JOIN public.profiles p ON p.id = ce.student_id
  JOIN public.courses c ON c.id = ce.course_id
  LEFT JOIN public.profiles t ON t.id = c.teacher_id
  LEFT JOIN lesson_totals lt ON lt.for_course = c.id
  LEFT JOIN student_totals st ON st.for_course = c.id AND st.for_student = p.id
  WHERE p.role = 'student'
  ORDER BY p.full_name, c.title;
END;
$$;

REVOKE ALL ON FUNCTION public.get_all_student_progress() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_all_student_progress() TO authenticated;
