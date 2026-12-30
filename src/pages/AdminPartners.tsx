import { useState, useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Handshake, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import { Check } from "lucide-react";
import {
  EmptyState, Field, PageHeader, PageSkeleton, Panel, StatStrip, StatusPill, Toolbar, type PillTone,
} from "@/components/shell/page";

type PartnerRequest = {
  id: string;
  name: string;
  email: string;
  phone: string;
  organization: string;
  message: string | null;
  status: "pending" | "contacted" | "approved" | "rejected";
  admin_notes: string | null;
  created_at: string;
  reviewed_at: string | null;
};

const AdminPartners = () => {
  const [requests, setRequests] = useState<PartnerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<PartnerRequest | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [adminNotes, setAdminNotes] = useState("");

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const { data, error } = await supabase
        .from("partner_requests")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error("Error fetching requests:", error);
      toast.error("Failed to load partner requests");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: PartnerRequest["status"]) => {
    try {
      const { error } = await supabase
        .from("partner_requests")
        .update({ 
          status, 
          admin_notes: adminNotes || null,
          reviewed_at: new Date().toISOString()
        })
        .eq("id", id);

      if (error) throw error;
      toast.success(`Status updated to ${status}`);
      fetchRequests();
      setViewDialogOpen(false);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async () => {
    if (!selectedRequest) return;

    try {
      const { error } = await supabase
        .from("partner_requests")
        .delete()
        .eq("id", selectedRequest.id);

      if (error) throw error;
      toast.success("Request deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedRequest(null);
      fetchRequests();
    } catch (error) {
      console.error("Error deleting request:", error);
      toast.error("Failed to delete request");
    }
  };

  const openViewDialog = (request: PartnerRequest) => {
    setSelectedRequest(request);
    setAdminNotes(request.admin_notes || "");
    setViewDialogOpen(true);
  };

  const filteredRequests = statusFilter === "all" 
    ? requests 
    : requests.filter(r => r.status === statusFilter);

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === "pending").length,
    contacted: requests.filter(r => r.status === "contacted").length,
    approved: requests.filter(r => r.status === "approved").length,
  };


  if (loading) return <AppShell role="admin"><PageSkeleton /></AppShell>;

  return (
    <AppShell role="admin">
      <PageHeader title="Partner requests" description="Organisations that wrote to you from the website." />

      <StatStrip stats={[
        { label: "All requests", value: stats.total, onClick: () => setStatusFilter("all") },
        { label: "Pending", value: stats.pending, tone: stats.pending > 0 ? "attention" : "default", onClick: () => setStatusFilter("pending") },
        { label: "Contacted", value: stats.contacted, onClick: () => setStatusFilter("contacted") },
        { label: "Approved", value: stats.approved, onClick: () => setStatusFilter("approved") },
      ]} />

      <Toolbar>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-52" aria-label="Status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {Object.entries(statuses).map(([value, status]) => <SelectItem key={value} value={value}>{status.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </Toolbar>

      <Panel flush>
        {filteredRequests.length === 0 ? (
          <EmptyState bare icon={Handshake} title="No partner requests" description="Requests sent from the landing page appear here." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Received</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="min-w-56">
                    <p className="font-semibold text-forest">{request.organization}</p>
                    {request.message && <p className="line-clamp-1 max-w-sm text-meta">{request.message}</p>}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-forest">{request.name}</p>
                    <p className="text-meta">{request.email}</p>
                  </TableCell>
                  <TableCell><StatusPill tone={statuses[request.status]?.tone}>{statuses[request.status]?.label}</StatusPill></TableCell>
                  <TableCell className="tabular whitespace-nowrap text-muted-foreground">{format(new Date(request.created_at), "d MMM yyyy")}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" onClick={() => openViewDialog(request)}>Review</Button>
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" onClick={() => { setSelectedRequest(request); setDeleteDialogOpen(true); }} aria-label={`Delete the request from ${request.organization}`}><Trash2 /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          {selectedRequest && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedRequest.organization}</DialogTitle>
                <DialogDescription>Received {format(new Date(selectedRequest.created_at), "d MMMM yyyy 'at' HH:mm")}</DialogDescription>
              </DialogHeader>
              <div className="space-y-5">
                <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-y-2 rounded-lg border px-4 py-3.5 text-sm">
                  <dt className="text-muted-foreground">Contact</dt><dd className="font-medium text-forest">{selectedRequest.name}</dd>
                  <dt className="text-muted-foreground">Email</dt><dd className="truncate"><a className="link" href={`mailto:${selectedRequest.email}`}>{selectedRequest.email}</a></dd>
                  <dt className="text-muted-foreground">Phone</dt><dd><a className="link" href={`tel:${selectedRequest.phone}`}>{selectedRequest.phone}</a></dd>
                </dl>
                {selectedRequest.message && <p className="whitespace-pre-wrap text-sm leading-6 text-slate-green">{selectedRequest.message}</p>}
                <Field label="Notes" htmlFor="admin_notes" hint="Only admins see these. They are saved when you change the status.">
                  <Textarea id="admin_notes" rows={3} value={adminNotes} onChange={(event) => setAdminNotes(event.target.value)} />
                </Field>
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-forest">Set status and save notes</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(statuses) as PartnerRequest["status"][]).map((status) => (
                      <Button key={status} variant="outline" aria-pressed={selectedRequest.status === status} className="justify-between aria-pressed:border-forest aria-pressed:bg-leaf/60" onClick={() => updateStatus(selectedRequest.id, status)}>
                        {statuses[status].label}{selectedRequest.status === status && <Check />}
                      </Button>
                    ))}
                  </div>
                </fieldset>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this request?</AlertDialogTitle>
            <AlertDialogDescription>The request from {selectedRequest?.name} at {selectedRequest?.organization} is removed for good.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className={buttonVariants({ variant: "destructive" })}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
};

const statuses: Record<PartnerRequest["status"], { label: string; tone: PillTone }> = {
  pending: { label: "Pending", tone: "amber" },
  contacted: { label: "Contacted", tone: "blue" },
  approved: { label: "Approved", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
};

export default AdminPartners;
