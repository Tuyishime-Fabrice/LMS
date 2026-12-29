import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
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
import { Users } from "lucide-react";
import {
  EmptyState, Field, PageHeader, PageSkeleton, Panel, Person, SearchField, StatStrip, StatusPill, Toolbar,
} from "@/components/shell/page";

interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  pricing_tier?: string;
  created_at: string;
  is_suspended: boolean;
  suspension_reason: string | null;
  teacher_approved: boolean;
  last_login: string | null;
}

const AdminUsers = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    checkAdminAccess();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, searchQuery, roleFilter, statusFilter]);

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

      await fetchUsers();
    } catch (error: any) {
      console.error("Error:", error);
      navigate("/");
    }
  };

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase.rpc("get_all_profiles");

      if (error) throw error;
      setUsers(data || []);
    } catch (error: any) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = users;

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (user) =>
          user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Role filter
    if (roleFilter !== "all") {
      filtered = filtered.filter((user) => user.role === roleFilter);
    }

    // Status filter
    if (statusFilter === "active") {
      filtered = filtered.filter((user) => !user.is_suspended);
    } else if (statusFilter === "suspended") {
      filtered = filtered.filter((user) => user.is_suspended);
    }

    setFilteredUsers(filtered);
  };

  const handleSuspend = async () => {
    if (!selectedUser || !suspensionReason.trim()) {
      toast.error("Please provide a reason for suspension");
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase.rpc("suspend_user", {
        p_user_id: selectedUser.id,
        p_suspension_reason: suspensionReason
      });

      if (error) throw error;

      toast.success(`${selectedUser.full_name} has been suspended`);
      setShowSuspendDialog(false);
      setSelectedUser(null);
      setSuspensionReason("");
      fetchUsers();
    } catch (error: any) {
      console.error("Error suspending user:", error);
      toast.error(error.message || "Failed to suspend user");
    } finally {
      setProcessing(false);
    }
  };

  const handleUnsuspend = async (user: UserProfile) => {
    setProcessing(true);
    try {
      const { error } = await supabase.rpc("unsuspend_user", {
        p_user_id: user.id
      });

      if (error) throw error;

      toast.success(`${user.full_name} has been unsuspended`);
      fetchUsers();
    } catch (error: any) {
      console.error("Error unsuspending user:", error);
      toast.error(error.message || "Failed to unsuspend user");
    } finally {
      setProcessing(false);
    }
  };

  const updatePricingTier = async (userId: string, tier: string) => {
    setProcessing(true);
    try {
      const { data, error } = await supabase.rpc("update_user_pricing_tier", {
        p_user_id: userId,
        p_pricing_tier: tier,
      });

      if (error) throw error;
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid update response");
      if (!data.success) throw new Error(String(data.error || "Update failed"));

      toast.success("Pricing tier updated");
      fetchUsers();
    } catch (error: any) {
      toast.error(error.message || "Failed to update pricing tier");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <AppShell role="admin"><PageSkeleton /></AppShell>;

  return (
    <AppShell role="admin">
      <PageHeader title="Users" description="Everyone with an account: role, pricing tier and access." />

      <StatStrip stats={[
        { label: "All users", value: users.length, onClick: () => { setRoleFilter("all"); setStatusFilter("all"); } },
        { label: "Students", value: users.filter((user) => user.role === "student").length, onClick: () => setRoleFilter("student") },
        { label: "Teachers", value: users.filter((user) => user.role === "teacher").length, onClick: () => setRoleFilter("teacher") },
        { label: "Suspended", value: users.filter((user) => user.is_suspended).length, onClick: () => setStatusFilter("suspended") },
      ]} />

      <Toolbar>
        <SearchField placeholder="Search by name or email" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Role"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            <SelectItem value="student">Students</SelectItem>
            <SelectItem value="teacher">Teachers</SelectItem>
            <SelectItem value="admin">Admins</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
          </SelectContent>
        </Select>
      </Toolbar>

      <Panel flush>
        {filteredUsers.length === 0 ? (
          <EmptyState bare icon={Users} title="No users match" description="Try another name, role or status." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Pricing tier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell><Person name={user.full_name || "Unknown"} detail={user.email} src={user.avatar_url} /></TableCell>
                  <TableCell>
                    <StatusPill tone={user.role === "admin" ? "forest" : user.role === "teacher" ? "blue" : "neutral"} className="capitalize">{user.role}</StatusPill>
                  </TableCell>
                  <TableCell>
                    {user.role === "student" ? (
                      <Select value={user.pricing_tier || "standard"} onValueChange={(value) => updatePricingTier(user.id, value)} disabled={processing}>
                        <SelectTrigger className="h-9 w-36" aria-label={`Pricing tier for ${user.full_name}`}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="standard">Standard</SelectItem>
                          <SelectItem value="student">Student</SelectItem>
                          <SelectItem value="ngo">NGO</SelectItem>
                          <SelectItem value="corporate">Corporate</SelectItem>
                          <SelectItem value="partner">Partner</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : <span className="text-muted-foreground">–</span>}
                  </TableCell>
                  <TableCell>
                    {user.is_suspended ? <StatusPill tone="red">Suspended</StatusPill> : <StatusPill tone="green">Active</StatusPill>}
                  </TableCell>
                  <TableCell className="tabular whitespace-nowrap text-muted-foreground">{format(new Date(user.created_at), "d MMM yyyy")}</TableCell>
                  <TableCell className="text-right">
                    {user.is_suspended ? (
                      <Button size="sm" variant="outline" onClick={() => handleUnsuspend(user)} disabled={processing}>Restore</Button>
                    ) : user.role !== "admin" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive-surface hover:text-destructive-ink"
                        onClick={() => { setSelectedUser(user); setShowSuspendDialog(true); }}
                        disabled={processing}
                      >
                        Suspend
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
      <p className="mt-3 text-meta" aria-live="polite">{filteredUsers.length} of {users.length} users</p>

      <Dialog open={showSuspendDialog} onOpenChange={setShowSuspendDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suspend {selectedUser?.full_name}?</DialogTitle>
            <DialogDescription>They lose access until you restore the account. They will see the reason you give.</DialogDescription>
          </DialogHeader>
          <Field label="Reason" htmlFor="suspension-reason" required>
            <Textarea id="suspension-reason" rows={4} placeholder="Explain why this account is being suspended" value={suspensionReason} onChange={(event) => setSuspensionReason(event.target.value)} />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSuspendDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleSuspend} disabled={processing || !suspensionReason.trim()}>Suspend account</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default AdminUsers;
