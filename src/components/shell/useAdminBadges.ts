import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAppAuth } from "@/contexts/AuthContext";

/** Counts shown beside admin navigation items, the same on every admin page. */
export function useAdminBadges(enabled: boolean) {
  const { user, profile } = useAppAuth();
  const { data } = useQuery({
    queryKey: ["admin-nav-badges", user?.id],
    enabled: enabled && profile?.role === "admin",
    staleTime: 60_000,
    queryFn: async () => {
      const { data: stats, error } = await supabase.rpc("get_admin_dashboard_stats");
      if (error) throw error;
      const row = stats && typeof stats === "object" && !Array.isArray(stats) ? stats : {};
      return { pendingTeachers: Number(row.pendingTeachers) || 0, pendingCourses: Number(row.pendingCourses) || 0 };
    },
  });
  return data;
}
