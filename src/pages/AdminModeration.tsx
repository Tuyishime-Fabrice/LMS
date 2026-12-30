import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/shell/AppShell";
import { format } from "date-fns";
import { EmptyState, Field, PageHeader, PageSkeleton } from "@/components/shell/page";
import { CourseThumb } from "@/features/learning/CourseThumb";

interface PendingCourse {
  course_id: string;
  course_title: string;
  teacher_id: string;
  teacher_name: string;
  update_submitted_at: string;
  update_notes: string | null;
  thumbnail_url: string | null;
}

const AdminModeration = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [pendingCourses, setPendingCourses] = useState<PendingCourse[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<PendingCourse | null>(null);
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject">("approve");
  const [reviewNotes, setReviewNotes] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role !== "admin") {
        toast.error("Access denied");
        navigate("/");
        return;
      }

      await fetchPendingCourses();
    } catch (error: any) {
      console.error("Error:", error);
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingCourses = async () => {
    try {
      const { data, error } = await supabase.rpc("get_pending_course_updates");

      if (error) throw error;
      setPendingCourses(data || []);
    } catch (error: any) {
      console.error("Error fetching pending courses:", error);
      toast.error("Failed to load pending course updates");
    }
  };

  const handleReview = (course: PendingCourse, action: "approve" | "reject") => {
    setSelectedCourse(course);
    setReviewAction(action);
    setReviewNotes("");
    setShowReviewDialog(true);
  };

  const submitReview = async () => {
    if (!selectedCourse) return;

    if (reviewAction === "reject" && !reviewNotes.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    setProcessing(true);
    try {
      const functionName = reviewAction === "approve" 
        ? "approve_course_update" 
        : "reject_course_update";

      const { error } = await supabase.rpc(functionName, {
        p_course_id: selectedCourse.course_id,
        p_review_notes: reviewNotes || null,
      });

      if (error) throw error;

      toast.success(
        reviewAction === "approve"
          ? "Course update approved successfully"
          : "Course update rejected"
      );

      setShowReviewDialog(false);
      await fetchPendingCourses();
    } catch (error: any) {
      console.error("Error reviewing course:", error);
      toast.error("Failed to process review");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <AppShell role="admin"><PageSkeleton stats={false} /></AppShell>;

  const approving = reviewAction === "approve";

  return (
    <AppShell role="admin">
      <PageHeader title="Course updates" description="Changes to published courses that need your approval." />

      {pendingCourses.length === 0 ? (
        <EmptyState icon={Check} title="All caught up" description="Updates that teachers send for review appear here." />
      ) : (
        <ul className="surface divide-y">
          {pendingCourses.map((course) => (
            <li key={course.course_id} className="flex flex-col gap-5 px-5 py-5 sm:px-6 lg:flex-row lg:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-4">
                <CourseThumb src={course.thumbnail_url} title={course.course_title} className="h-16 w-24 shrink-0 rounded-lg" />
                <div className="min-w-0">
                  <h2 className="text-card-title">{course.course_title}</h2>
                  <p className="text-meta">{course.teacher_name} · {format(new Date(course.update_submitted_at), "d MMM yyyy")}</p>
                  {course.update_notes && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-green">{course.update_notes}</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => handleReview(course, "approve")}><Check />Approve</Button>
                <Button size="sm" variant="outline" onClick={() => handleReview(course, "reject")}>Reject</Button>
                <Button size="sm" variant="ghost" onClick={() => navigate(`/course/${course.course_id}`)}>View course</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{approving ? "Approve this update?" : "Reject this update?"}</DialogTitle>
            <DialogDescription>{selectedCourse?.course_title} by {selectedCourse?.teacher_name}</DialogDescription>
          </DialogHeader>
          <Field label={approving ? "Notes for the teacher" : "Reason"} htmlFor="review-notes" required={!approving}>
            <Textarea id="review-notes" rows={4} value={reviewNotes} onChange={(event) => setReviewNotes(event.target.value)} />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReviewDialog(false)}>Cancel</Button>
            <Button variant={approving ? "default" : "destructive"} onClick={submitReview} disabled={processing || (!approving && !reviewNotes.trim())}>
              {processing ? "Saving..." : approving ? "Approve update" : "Reject update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default AdminModeration;
