import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { StatusPill } from "@/components/shell/page";

const TeacherPendingApproval = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    checkApprovalStatus();
  }, []);

  const checkApprovalStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error) throw error;

      // If approved, redirect to teacher dashboard
      if (profileData.teacher_approved) {
        toast.success("Your account has been approved!");
        navigate("/teacher/dashboard");
        return;
      }

      // If rejected, show rejection reason
      if (profileData.teacher_approval_status === "rejected") {
        toast.error("Your teacher application was not approved");
      }

      setProfile(profileData);
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Failed to check approval status");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  if (loading) return <LoadingSpinner />;

  const rejected = profile?.teacher_approval_status === "rejected";

  return (
    <AuthLayout
      title={rejected ? "Your application was not approved" : "Your application is under review"}
      lead={rejected ? profile?.teacher_rejection_reason || "No reason was given." : "An admin reviews every new teacher. This usually takes 24 to 48 hours."}
      footer={<>Need help? Write to <a href="mailto:support@datapluslearning.com" className="link font-semibold">support@datapluslearning.com</a></>}
    >
      <dl className="surface divide-y text-sm">
        {[
          ["Name", profile?.full_name],
          ["Email", profile?.email],
          ["Status", <StatusPill key="status" tone={rejected ? "red" : "amber"}>{rejected ? "Not approved" : "Pending approval"}</StatusPill>],
        ].map(([label, value], index) => (
          <div key={index} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="truncate font-medium text-forest">{value}</dd>
          </div>
        ))}
      </dl>
      {!rejected && (
        <p className="mt-5 text-sm leading-6 text-slate-green">You receive an email when your account is approved. After that you can open the teacher dashboard and build your first course.</p>
      )}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Button size="lg" onClick={checkApprovalStatus}>Check again</Button>
        <Button size="lg" variant="outline" onClick={handleSignOut}><LogOut />Sign out</Button>
      </div>
    </AuthLayout>
  );
};

export default TeacherPendingApproval;
