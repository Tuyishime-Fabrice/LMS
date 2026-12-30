import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { JoinRequestList } from "@/components/JoinRequestList";

interface JoinRequest {
  id: string;
  cohort_id: string;
  student_id: string;
  status: string;
  message: string | null;
  created_at: string;
  cohorts: {
    name: string;
    course_id: string;
    courses: {
      title: string;
    };
  };
  profiles: {
    full_name: string;
    email: string;
    avatar_url: string | null;
  };
}

export function CohortJoinRequests() {
  const { t } = useTranslation();
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Check if cohorts table exists first
      const { data, error } = await supabase
        .from("cohort_join_requests")
        .select(`
          *,
          cohorts (
            name,
            course_id,
            courses (
              title
            )
          ),
          profiles:student_id (
            full_name,
            email,
            avatar_url
          )
        `)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) {
        // If table doesn't exist or other error, just set empty array and hide component
        console.log("Cohort join requests not available:", error.message);
        setRequests([]);
        setHasError(true);
        return;
      }

      // Filter by teacher_id in the frontend since the join filter might not work
      const filteredData = (data || []).filter((request: any) => 
        request.cohorts?.teacher_id === user.id
      );
      
      setRequests(filteredData);
    } catch (error: any) {
      console.error("Error fetching requests:", error);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (request: JoinRequest) => {
    setProcessing(true);
    try {
      // Check if student is already enrolled
      const { data: existingEnrollment } = await supabase
        .from("course_enrollments")
        .select("id")
        .eq("student_id", request.student_id)
        .eq("course_id", request.cohorts.course_id)
        .single();

      if (existingEnrollment) {
        // Update existing enrollment with cohort name
        const { error: updateError } = await supabase
          .from("course_enrollments")
          .update({ cohort_name: request.cohorts.name })
          .eq("id", existingEnrollment.id);

        if (updateError) throw updateError;
      } else {
        // Create new enrollment with cohort name
        const { error: enrollError } = await supabase
          .from("course_enrollments")
          .insert({
            student_id: request.student_id,
            course_id: request.cohorts.course_id,
            cohort_name: request.cohorts.name,
          });

        if (enrollError) throw enrollError;
      }

      // Update request status
      const { error: statusError } = await supabase
        .from("cohort_join_requests")
        .update({ status: "approved" })
        .eq("id", request.id);

      if (statusError) throw statusError;

      toast.success(t("cohort.requestApproved"));
      fetchRequests();
    } catch (error: any) {
      console.error("Error approving request:", error);
      toast.error(t("common.error"), {
        description: error.message,
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (requestId: string) => {
    setProcessing(true);
    try {
      const { error } = await supabase
        .from("cohort_join_requests")
        .update({ status: "rejected" })
        .eq("id", requestId);

      if (error) throw error;

      toast.success(t("cohort.requestRejected"));
      fetchRequests();
    } catch (error: any) {
      console.error("Error rejecting request:", error);
      toast.error(t("common.error"), {
        description: error.message,
      });
    } finally {
      setProcessing(false);
    }
  };

  // Don't render anything if there's an error (table doesn't exist)
  if (hasError) {
    return null;
  }

  if (loading) {
    return null; // Don't show loading state, just hide component
  }

  // Don't render if no requests
  if (requests.length === 0) {
    return null;
  }

  return (
    <JoinRequestList
      title={t("cohort.joinRequests")}
      description={t("cohort.manageStudentRequests")}
      busy={processing}
      requests={requests.map((request) => ({
        id: request.id,
        name: request.profiles.full_name,
        email: request.profiles.email,
        avatar: request.profiles.avatar_url,
        cohort: `${request.cohorts.name} · ${request.cohorts.courses.title}`,
        message: request.message,
        onApprove: () => handleApprove(request),
        onReject: () => handleReject(request.id),
      }))}
    />
  );
}
