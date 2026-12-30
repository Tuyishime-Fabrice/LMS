import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppShell } from "@/components/shell/AppShell";
import { format } from "date-fns";
import { EmptyState, Field, InitialsAvatar, PageHeader, PageSkeleton } from "@/components/shell/page";

interface PendingTeacher {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  created_at: string;
  teacher_approval_status: string;
}

const AdminTeacherApprovals = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [teachers, setTeachers] = useState<PendingTeacher[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<PendingTeacher | null>(null);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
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

      await fetchPendingTeachers();
    } catch (error: any) {
      console.error("Error:", error);
      navigate("/");
    }
  };

  const fetchPendingTeachers = async () => {
    try {
      // Use RPC function to get all profiles
      const { data: allProfiles, error } = await supabase.rpc("get_all_profiles");

      if (error) throw error;

      // Filter for pending teachers
      const pendingTeachers = (allProfiles || []).filter(
        (p: any) => p.role === "teacher" && p.teacher_approval_status === "pending"
      );

      setTeachers(pendingTeachers);
    } catch (error: any) {
      console.error("Error fetching teachers:", error);
      toast.error("Failed to load pending teachers");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (teacher: PendingTeacher) => {
    setProcessing(true);
    try {
      const { error } = await supabase.rpc("approve_teacher", {
        p_teacher_id: teacher.id
      });

      if (error) throw error;

      toast.success(`${teacher.full_name} has been approved as a teacher!`);
      fetchPendingTeachers();
    } catch (error: any) {
      console.error("Error approving teacher:", error);
      toast.error("Failed to approve teacher");
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedTeacher || !rejectionReason.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase.rpc("reject_teacher", {
        p_teacher_id: selectedTeacher.id,
        p_rejection_reason: rejectionReason
      });

      if (error) throw error;

      toast.success(`${selectedTeacher.full_name}'s application has been rejected`);
      setShowRejectDialog(false);
      setSelectedTeacher(null);
      setRejectionReason("");
      fetchPendingTeachers();
    } catch (error: any) {
      console.error("Error rejecting teacher:", error);
      toast.error("Failed to reject teacher");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <AppShell role="admin"><PageSkeleton stats={false} /></AppShell>;

  return (
    <AppShell role="admin">
      <PageHeader
        title="Teacher approvals"
        description={teachers.length ? `${teachers.length} ${teachers.length === 1 ? "application" : "applications"} to review.` : "Review and approve teacher applications."}
      />

      {teachers.length === 0 ? (
        <EmptyState icon={Check} title="All caught up" description="New teacher applications appear here for review." />
      ) : (
        <ul className="surface divide-y">
          {teachers.map((teacher) => (
            <li key={teacher.id} className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex min-w-0 items-center gap-4">
                <InitialsAvatar name={teacher.full_name} src={teacher.avatar_url} className="h-12 w-12 text-sm" />
                <div className="min-w-0">
                  <h2 className="truncate text-card-title">{teacher.full_name}</h2>
                  <p className="truncate text-sm leading-6 text-slate-green">{teacher.email}</p>
                  <p className="text-meta">Applied {format(new Date(teacher.created_at), "d MMMM yyyy")}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button onClick={() => handleApprove(teacher)} disabled={processing}><Check />Approve</Button>
                <Button variant="outline" onClick={() => { setSelectedTeacher(teacher); setShowRejectDialog(true); }} disabled={processing}><X />Reject</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject this application?</DialogTitle>
            <DialogDescription>Tell {selectedTeacher?.full_name} why, so they know what to change.</DialogDescription>
          </DialogHeader>
          <Field label="Reason" htmlFor="rejection-reason" required>
            <Textarea id="rejection-reason" rows={4} placeholder="Explain why this application is being rejected" value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={processing || !rejectionReason.trim()}>Reject application</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default AdminTeacherApprovals;
