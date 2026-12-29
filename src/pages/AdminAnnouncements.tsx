import { z } from "zod";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AppShell } from "@/components/shell/AppShell";
import { format } from "date-fns";
import { Megaphone } from "lucide-react";
import { EmptyState, Field, PageHeader, PageSkeleton, StatusPill } from "@/components/shell/page";

interface Announcement {
  id: string;
  title: string;
  message: string;
  target_audience: string;
  is_active: boolean;
  created_at: string;
  expires_at: string | null;
}

export default function AdminAnnouncements() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [processing, setProcessing] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [targetAudience, setTargetAudience] = useState<string>("all");

  useEffect(() => { checkAdminAccess(); }, []);

  const checkAdminAccess = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/auth"); return; }
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      if (profile?.role !== "admin") { toast.error("Access denied"); navigate("/"); return; }
      await fetchAnnouncements();
    } catch (error) { console.error("Error:", error); navigate("/"); }
  };

  const fetchAnnouncements = async () => {
    try {
      const { data, error } = await supabase.from("announcements").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      setAnnouncements(data || []);
    } catch (error) { console.error("Error:", error); toast.error("Failed to load announcements"); }
    finally { setLoading(false); }
  };

  const handleCreate = async () => {
    if (!title.trim() || !message.trim()) { toast.error("Please fill in all fields"); return; }
    setProcessing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("announcements").insert({ title: title.trim(), message: message.trim(), target_audience: z.enum(["all", "students", "teachers"]).parse(targetAudience), created_by: user?.id });
      if (error) throw error;
      toast.success("Announcement created!");
      setShowCreateDialog(false);
      setTitle(""); setMessage(""); setTargetAudience("all");
      fetchAnnouncements();
    } catch (error: any) { toast.error(error.message || "Failed to create"); }
    finally { setProcessing(false); }
  };

  const handleDelete = async () => {
    if (!selectedAnnouncement) return;
    setProcessing(true);
    try {
      const { error } = await supabase.from("announcements").delete().eq("id", selectedAnnouncement.id);
      if (error) throw error;
      toast.success("Announcement deleted");
      setShowDeleteDialog(false);
      setSelectedAnnouncement(null);
      fetchAnnouncements();
    } catch (error: any) { toast.error(error.message || "Failed to delete"); }
    finally { setProcessing(false); }
  };

  const toggleActive = async (announcement: Announcement) => {
    try {
      const { error } = await supabase.from("announcements").update({ is_active: !announcement.is_active }).eq("id", announcement.id);
      if (error) throw error;
      toast.success(announcement.is_active ? "Deactivated" : "Activated");
      fetchAnnouncements();
    } catch (error: any) { toast.error("Failed to update"); }
  };

  if (loading) return <AppShell role="admin"><PageSkeleton stats={false} /></AppShell>;

  const newAnnouncement = <Button onClick={() => setShowCreateDialog(true)}><Plus />New announcement</Button>;

  return (
    <AppShell role="admin">
      <PageHeader title="Announcements" description="Messages to students, teachers or everyone." actions={newAnnouncement} />

      {announcements.length === 0 ? (
        <EmptyState icon={Megaphone} title="No announcements yet" description="Write the first one and choose who should see it." action={newAnnouncement} />
      ) : (
        <ul className="surface divide-y">
          {announcements.map((announcement) => (
            <li key={announcement.id} className="grid gap-x-8 gap-y-4 px-5 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-card-title">{announcement.title}</h2>
                  <StatusPill tone={announcement.is_active ? "green" : "neutral"}>{announcement.is_active ? "Active" : "Inactive"}</StatusPill>
                </div>
                <p className="mt-0.5 text-meta">
                  {audienceLabels[announcement.target_audience] || announcement.target_audience} · {format(new Date(announcement.created_at), "d MMM yyyy")}
                </p>
                <p className="mt-2.5 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-slate-green">{announcement.message}</p>
              </div>
              <div className="flex items-start gap-1">
                <Button size="sm" variant="outline" onClick={() => toggleActive(announcement)}>{announcement.is_active ? "Deactivate" : "Activate"}</Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-9 w-9 text-muted-foreground hover:text-destructive"
                  aria-label={`Delete ${announcement.title}`}
                  onClick={() => { setSelectedAnnouncement(announcement); setShowDeleteDialog(true); }}
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New announcement</DialogTitle>
            <DialogDescription>It appears in the notifications of the people you choose.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <Field label="Audience" htmlFor="audience">
              <Select value={targetAudience} onValueChange={setTargetAudience}>
                <SelectTrigger id="audience"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(audienceLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Title" htmlFor="announcement-title">
              <Input id="announcement-title" value={title} onChange={(event) => setTitle(event.target.value)} />
            </Field>
            <Field label="Message" htmlFor="announcement-message">
              <Textarea id="announcement-message" rows={5} value={message} onChange={(event) => setMessage(event.target.value)} />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={processing || !title.trim() || !message.trim()}>{processing ? "Sending..." : "Send announcement"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this announcement?</AlertDialogTitle>
            <AlertDialogDescription>"{selectedAnnouncement?.title}" will be removed for everyone. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className={buttonVariants({ variant: "destructive" })} onClick={handleDelete}>{processing ? "Deleting..." : "Delete"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

const audienceLabels: Record<string, string> = { all: "Everyone", students: "Students only", teachers: "Teachers only" };
