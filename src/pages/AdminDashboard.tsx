import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BookOpen, UserCheck, Pencil, ClipboardList, Award, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/shell/AppShell";
import {
  EmptyState, PageHeader, PageSkeleton, Panel, SectionHeader, StatStrip,
} from "@/components/shell/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GrowthChart, type GrowthPoint } from "@/components/admin/GrowthChart";
import { Link } from "react-router-dom";
import { Ban, Check, Plus } from "lucide-react";

type TimePeriod = "week" | "month" | "year";

interface Stats {
  totalUsers: number;
  totalStudents: number;
  totalTeachers: number;
  pendingTeachers: number;
  totalCourses: number;
  pendingCourses: number;
  activeUsers: number;
  suspendedUsers: number;
  onlineStudents: number;
  onlineTeachers: number;
  onlineUsers: number;
  activeThisWeek: number;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalStudents: 0,
    totalTeachers: 0,
    pendingTeachers: 0,
    totalCourses: 0,
    pendingCourses: 0,
    activeUsers: 0,
    suspendedUsers: 0,
    onlineStudents: 0,
    onlineTeachers: 0,
    onlineUsers: 0,
    activeThisWeek: 0,
  });
  const [userGrowth, setUserGrowth] = useState<GrowthPoint[]>([]);
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("week");

  useEffect(() => {
    checkAdminAccess();
  }, []);

  useEffect(() => {
    if (!loading) {
      fetchUserGrowth();
    }
  }, [timePeriod, loading]);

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
        toast.error("Access denied. Admin privileges required.");
        navigate("/");
        return;
      }

      await fetchStats();
    } catch (error: any) {
      console.error("Error checking admin access:", error);
      toast.error("Failed to verify admin access");
      navigate("/");
    }
  };

  const fetchStats = async () => {
    try {
      // Try to use the new RPC function first
      const { data: dashboardStats, error: rpcError } = await supabase.rpc("get_admin_dashboard_stats");

      if (!rpcError && dashboardStats && typeof dashboardStats === "object" && !Array.isArray(dashboardStats)) {
        setStats({
          totalUsers: Number(dashboardStats.totalUsers) || 0,
          totalStudents: Number(dashboardStats.totalStudents) || 0,
          totalTeachers: Number(dashboardStats.totalTeachers) || 0,
          pendingTeachers: Number(dashboardStats.pendingTeachers) || 0,
          totalCourses: Number(dashboardStats.totalCourses) || 0,
          pendingCourses: Number(dashboardStats.pendingCourses) || 0,
          activeUsers: Number(dashboardStats.activeThisWeek) || 0,
          suspendedUsers: Number(dashboardStats.suspendedUsers) || 0,
          onlineStudents: Number(dashboardStats.onlineStudents) || 0,
          onlineTeachers: Number(dashboardStats.onlineTeachers) || 0,
          onlineUsers: Number(dashboardStats.onlineUsers) || 0,
          activeThisWeek: Number(dashboardStats.activeThisWeek) || 0,
        });
      } else {
        // Fallback to manual queries if RPC not available
        const { data: allProfiles, error: profilesError } = await supabase.rpc("get_all_profiles");

        if (profilesError) {
          console.error("Error fetching profiles:", profilesError);
          throw profilesError;
        }

        const totalUsers = allProfiles?.length || 0;
        const totalStudents = allProfiles?.filter((p: any) => p.role === "student").length || 0;
        const totalTeachers = allProfiles?.filter((p: any) => p.role === "teacher").length || 0;
        const pendingTeachers = allProfiles?.filter(
          (p: any) => p.role === "teacher" && p.teacher_approval_status === "pending"
        ).length || 0;
        const suspendedUsers = allProfiles?.filter((p: any) => p.is_suspended === true).length || 0;

        // Active users (active in last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const activeUsers = allProfiles?.filter((p: any) => {
          const lastActivity = p.last_activity || p.last_login || p.updated_at;
          if (!lastActivity) return false;
          return new Date(lastActivity) >= sevenDaysAgo;
        }).length || 0;

        // Online users (active in last 5 minutes)
        const fiveMinutesAgo = new Date();
        fiveMinutesAgo.setMinutes(fiveMinutesAgo.getMinutes() - 5);
        
        const onlineStudents = allProfiles?.filter((p: any) => {
          if (p.role !== "student") return false;
          const lastActivity = p.last_activity || p.last_login || p.updated_at;
          if (!lastActivity) return false;
          return new Date(lastActivity) >= fiveMinutesAgo;
        }).length || 0;

        const onlineTeachers = allProfiles?.filter((p: any) => {
          if (p.role !== "teacher") return false;
          const lastActivity = p.last_activity || p.last_login || p.updated_at;
          if (!lastActivity) return false;
          return new Date(lastActivity) >= fiveMinutesAgo;
        }).length || 0;

        const { data: courses } = await supabase
          .from("courses")
          .select("id, approval_status");

        const totalCourses = courses?.length || 0;
        const pendingCourses = courses?.filter((c: any) => c.approval_status === "pending").length || 0;

        setStats({
          totalUsers,
          totalStudents,
          totalTeachers,
          pendingTeachers,
          totalCourses,
          pendingCourses,
          activeUsers,
          suspendedUsers,
          onlineStudents,
          onlineTeachers,
          onlineUsers: onlineStudents + onlineTeachers,
          activeThisWeek: activeUsers,
        });
      }

      await fetchUserGrowth();
    } catch (error: any) {
      console.error("Error fetching stats:", error);
      toast.error("Failed to load dashboard stats");
    } finally {
      setLoading(false);
    }
  };

  const fetchUserGrowth = async () => {
    try {
      const now = new Date();
      let startDate = new Date();

      // Calculate date range based on time period
      if (timePeriod === "week") {
        startDate.setDate(now.getDate() - 6);
      } else if (timePeriod === "month") {
        startDate.setDate(now.getDate() - 29);
      } else if (timePeriod === "year") {
        startDate.setMonth(now.getMonth() - 11);
        startDate.setDate(1);
      }

      // Use RPC function to bypass RLS and get all profiles
      const { data: allUsers, error } = await supabase.rpc("get_all_profiles");

      if (error) throw error;

      // Generate all dates/periods in the range
      const periods: string[] = [];
      const periodKeys: string[] = [];
      const tempDate = new Date(startDate);

      if (timePeriod === "year") {
        // Generate 12 months
        for (let i = 0; i < 12; i++) {
          const d = new Date(startDate);
          d.setMonth(startDate.getMonth() + i);
          periods.push(d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }));
          periodKeys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
        }
      } else {
        // Generate days
        const days = timePeriod === "week" ? 7 : 30;
        for (let i = 0; i < days; i++) {
          const d = new Date(startDate);
          d.setDate(startDate.getDate() + i);
          if (timePeriod === "week") {
            periods.push(d.toLocaleDateString("en-US", { weekday: "short" }));
          } else {
            periods.push(d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit" }));
          }
          periodKeys.push(d.toISOString().split('T')[0]);
        }
      }

      // Calculate cumulative counts for each period
      const chartData = periods.map((label, index) => {
        const periodKey = periodKeys[index];
        let studentCount = 0;
        let teacherCount = 0;

        allUsers?.forEach((user) => {
          const userDate = new Date(user.created_at);
          let userKey: string;

          if (timePeriod === "year") {
            userKey = `${userDate.getFullYear()}-${String(userDate.getMonth() + 1).padStart(2, '0')}`;
            // Count users created up to and including this month
            if (userKey <= periodKey) {
              if (user.role === "student") studentCount++;
              else if (user.role === "teacher") teacherCount++;
            }
          } else {
            userKey = userDate.toISOString().split('T')[0];
            // Count users created up to and including this day
            if (userKey <= periodKey) {
              if (user.role === "student") studentCount++;
              else if (user.role === "teacher") teacherCount++;
            }
          }
        });

        return {
          date: label,
          students: studentCount,
          teachers: teacherCount,
        };
      });

      setUserGrowth(chartData);
    } catch (error: any) {
      console.error("Error fetching user growth:", error);
    }
  };

  if (loading) return <AppShell role="admin"><PageSkeleton /></AppShell>;

  const attention = [
    { count: stats.pendingTeachers, label: "Teacher applications to review", to: "/admin/teacher-approvals", icon: UserCheck },
    { count: stats.pendingCourses, label: "Courses waiting for approval", to: "/admin/courses", icon: BookOpen },
    { count: stats.suspendedUsers, label: "Suspended accounts", to: "/admin/users", icon: Ban },
  ].filter((item) => item.count > 0);

  return (
    <AppShell role="admin">
      <PageHeader
        title="Overview"
        description="People, courses and activity across the Academy."
        actions={<Button onClick={() => navigate("/create-course")}><Plus />Create course</Button>}
      />

      <StatStrip stats={[
        { label: "Users", value: stats.totalUsers, hint: `${stats.activeThisWeek} active this week`, onClick: () => navigate("/admin/users") },
        { label: "Students", value: stats.totalStudents, hint: `${stats.onlineStudents} online now` },
        { label: "Teachers", value: stats.totalTeachers, hint: `${stats.onlineTeachers} online now` },
        { label: "Courses", value: stats.totalCourses, hint: `${stats.pendingCourses} pending review`, onClick: () => navigate("/admin/courses") },
      ]} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <Tabs value={timePeriod} onValueChange={(value) => setTimePeriod(value as TimePeriod)} className="min-w-0">
          <Panel
            title="User growth"
            description="Accounts on the platform at the end of each period."
            action={
              <TabsList className="h-9">
                <TabsTrigger value="week">Week</TabsTrigger>
                <TabsTrigger value="month">Month</TabsTrigger>
                <TabsTrigger value="year">Year</TabsTrigger>
              </TabsList>
            }
          >
            <TabsContent value={timePeriod}><GrowthChart data={userGrowth} /></TabsContent>
          </Panel>
        </Tabs>

        <Panel flush title="Needs attention">
          {attention.length === 0 ? (
            <EmptyState bare icon={Check} title="Nothing waiting" description="New applications and course reviews show up here." />
          ) : (
            <ul className="divide-y">
              {attention.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-leaf/50">
                    <span className="tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-lime font-display text-lg font-semibold text-forest">{item.count}</span>
                    <span className="min-w-0 flex-1 text-sm font-medium leading-5 text-forest">{item.label}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-forest" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <dl className="grid grid-cols-2 divide-x border-t">
            <div className="px-5 py-4">
              <dt className="text-meta">Online now</dt>
              <dd className="tabular mt-1 font-display text-xl font-semibold text-forest">{stats.onlineUsers}</dd>
            </div>
            <div className="px-5 py-4">
              <dt className="text-meta">Active this week</dt>
              <dd className="tabular mt-1 font-display text-xl font-semibold text-forest">{stats.activeThisWeek}</dd>
            </div>
          </dl>
        </Panel>
      </div>

      <section aria-labelledby="course-management" className="mt-10">
        <SectionHeader id="course-management" title="Course management" />
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((shortcut) => (
            <li key={shortcut.to}>
              <Link to={shortcut.to} className="surface surface-interactive group flex h-full items-start gap-3.5 px-5 py-4">
                <shortcut.icon className="mt-0.5 h-5 w-5 shrink-0 text-eucalyptus group-hover:text-forest" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-card-title">{shortcut.title}</span>
                  <span className="mt-0.5 block text-meta">{shortcut.detail}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
};

const shortcuts = [
  { title: "All courses", detail: "View, approve and manage", to: "/admin/courses", icon: BookOpen },
  { title: "Course builder", detail: "Build or update content", to: "/create-course", icon: Pencil },
  { title: "Grades and quizzes", detail: "Quiz, assignment, capstone", to: "/admin/grades", icon: ClipboardList },
  { title: "Certificates", detail: "Issue and manage", to: "/admin/certificates", icon: Award },
];

export default AdminDashboard;
