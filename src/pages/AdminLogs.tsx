import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AppShell } from "@/components/shell/AppShell";
import { format } from "date-fns";
import { FileClock } from "lucide-react";
import {
  EmptyState, PageHeader, PageSkeleton, Panel, SearchField, StatusPill, Toolbar, type PillTone,
} from "@/components/shell/page";

interface ActivityLog {
  id: string;
  user_id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  details: any;
  created_at: string;
  user_full_name: string | null;
  user_email: string | null;
}

const AdminLogs = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<ActivityLog[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  useEffect(() => {
    checkAdminAccess();
  }, []);

  useEffect(() => {
    filterLogs();
  }, [logs, searchQuery, actionFilter]);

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

      await fetchLogs();
    } catch (error: any) {
      console.error("Error:", error);
      navigate("/");
    }
  };

  const fetchLogs = async () => {
    try {
      const { data, error } = await supabase.rpc("get_activity_logs", {
        p_limit: 100,
        p_offset: 0
      });

      if (error) throw error;
      setLogs(data || []);
    } catch (error: any) {
      console.error("Error fetching logs:", error);
      toast.error("Failed to load activity logs");
    } finally {
      setLoading(false);
    }
  };

  const filterLogs = () => {
    let filtered = logs;

    if (searchQuery) {
      filtered = filtered.filter(
        (log) =>
          log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
          log.user_full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          log.user_email?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (actionFilter !== "all") {
      filtered = filtered.filter((log) => log.action === actionFilter);
    }

    setFilteredLogs(filtered);
  };

  const uniqueActions = [...new Set(logs.map((log) => log.action))];

  if (loading) return <AppShell role="admin"><PageSkeleton stats={false} /></AppShell>;

  return (
    <AppShell role="admin">
      <PageHeader title="Activity logs" description="The latest 100 actions on the platform." />

      <Toolbar>
        <SearchField placeholder="Search by action, name or email" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-full sm:w-60" aria-label="Action"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All actions</SelectItem>
            {uniqueActions.map((action) => <SelectItem key={action} value={action}>{actionLabel(action)}</SelectItem>)}
          </SelectContent>
        </Select>
      </Toolbar>

      <Panel flush>
        {filteredLogs.length === 0 ? (
          <EmptyState bare icon={FileClock} title="No activity found" description="Approvals, suspensions and other changes are listed here." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead className="text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell><StatusPill tone={actionTones[log.action] || "neutral"}>{actionLabel(log.action)}</StatusPill></TableCell>
                  <TableCell>
                    <p className="font-medium text-forest">{log.user_full_name || "System"}</p>
                    <p className="text-meta">{log.user_email}</p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{log.entity_type}</TableCell>
                  <TableCell className="tabular whitespace-nowrap text-right text-muted-foreground">{format(new Date(log.created_at), "d MMM yyyy, HH:mm")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </AppShell>
  );
};

const actionTones: Record<string, PillTone> = {
  teacher_approved: "green",
  teacher_rejected: "red",
  user_suspended: "amber",
  user_unsuspended: "blue",
  course_approved: "green",
  course_rejected: "red",
};

function actionLabel(action: string) {
  const words = action.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export default AdminLogs;
