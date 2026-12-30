import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { AppShell } from "@/components/shell/AppShell";
import { format } from "date-fns";
import { EmptyState, Field, PageHeader, PageSkeleton } from "@/components/shell/page";
import { CourseThumb } from "@/features/learning/CourseThumb";

interface PendingCourseUpdate {
  course_id: string;
  course_title: string;
  teacher_id: string;
  teacher_name: string;
  update_submitted_at: string;
  update_notes: string | null;
  thumbnail_url: string | null;
}

const AdminCourseUpdates = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [pendingUpdates, setPendingUpdates] = useState<PendingCourseUpdate[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<PendingCourseUpdate | null>(null);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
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

      await fetchPendingUpdates();
    } catch (error: any) {
      console.error("Error:", error);
      navigate("/");
    }
  };

  const fetchPendingUpdates = async () => {
    try {
      const { data, error } = await supabase.rpc("get_pending_course_updates");

      if (error) throw error;
      setPendingUpdates(data || []);
    } catch (error: any) {
      console.error("Error fetching pending updates:", error);
      toast.error("Failed to load pending course updates");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (course: PendingCourseUpdate) => {
    setProcessing(true);
    try {
      const { error } = await supabase.rpc("approve_course_update", {
        p_course_id: course.course_id,
        p_review_notes: "Approved"
      });

      if (error) throw error;

      toast.success(`Course "${course.course_title}" update approved!`);
      fetchPendingUpdates();
    } catch (error: any) {
      console.error("Error approving course update:", error);
      toast.error(error.message || "Failed to approve course update");
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedCourse || !reviewNotes.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase.rpc("reject_course_update", {
        p_course_id: selectedCourse.course_id,
        p_review_notes: reviewNotes
      });

      if (error) throw error;

      toast.success(`Course "${selectedCourse.course_title}" update rejected`);
      setShowRejectDialog(false);
      setSelectedCourse(null);
      setReviewNotes("");
      fetchPendingUpdates();
    } catch (error: any) {
      console.error("Error rejecting course update:", error);
      toast.error(error.message || "Failed to reject course update");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <AppShell role="admin"><PageSkeleton stats={false} /></AppShell>;

  return (
    <AppShell role="admin">
      <PageHeader title="Course updates" description="Changes to published courses that need your approval." />

      {pendingUpdates.length === 0 ? (
        <EmptyState icon={Check} title="All caught up" description="Updates that teachers send for review appear here." />
      ) : (
        <ul className="surface divide-y">
          {pendingUpdates.map((course) => (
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
                <Button size="sm" onClick={() => handleApprove(course)} disabled={processing}><Check />Approve</Button>
                <Button size="sm" variant="outline" onClick={() => { setSelectedCourse(course); setShowRejectDialog(true); }} disabled={processing}>Reject</Button>
                <Button size="sm" variant="ghost" onClick={() => navigate(`/course/${course.course_id}`)}>View course</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject this update?</DialogTitle>
            <DialogDescription>Tell the teacher what to change in {selectedCourse?.course_title}.</DialogDescription>
          </DialogHeader>
          <Field label="Reason" htmlFor="reject-reason" required>
            <Textarea id="reject-reason" rows={4} value={reviewNotes} onChange={(event) => setReviewNotes(event.target.value)} />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={processing || !reviewNotes.trim()}>Reject update</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default AdminCourseUpdates;
