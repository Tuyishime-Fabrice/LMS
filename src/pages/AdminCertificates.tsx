import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Award, CheckCircle, FileSpreadsheet, ExternalLink, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import * as XLSX from "xlsx";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import {
  EmptyState, Field, PageHeader, PageSkeleton, Panel, Person, SearchField, StatStrip, StatusPill, Toolbar,
} from "@/components/shell/page";

interface EnrolledStudent {
  enrollment_id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  course_id: string;
  course_title: string;
  teacher_name: string;
  enrolled_at: string;
  certificate_id: string | null;
  certificate_status: string | null;
  certificate_url: string | null;
  certificate_notes: string | null;
}

interface Course { id: string; title: string; }

export default function AdminCertificates() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<EnrolledStudent[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [processing, setProcessing] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<EnrolledStudent | null>(null);
  const [certificateUrl, setCertificateUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { checkAdminAccess(); }, []);
  useEffect(() => { filterStudents(); }, [students, searchQuery, selectedCourse, statusFilter]);

  const checkAdminAccess = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/auth"); return; }
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      if (profile?.role !== "admin") { toast.error("Access denied"); navigate("/"); return; }
      await fetchData();
    } catch (error) { console.error("Error:", error); navigate("/"); }
  };

  const fetchData = async () => {
    try {
      // Fetch ALL enrolled students with their course info
      const { data: enrollments, error: enrollError } = await supabase
        .from("course_enrollments")
        .select(`
          id,
          student_id,
          course_id,
          enrolled_at,
          profiles:student_id (
            full_name,
            email
          ),
          courses (
            title,
            teacher_id,
            profiles:teacher_id (
              full_name
            )
          )
        `)
        .order("enrolled_at", { ascending: false });

      if (enrollError) throw enrollError;

      // Fetch existing certificates
      const { data: certificates, error: certError } = await supabase
        .from("certificates")
        .select("id, student_id, course_id, certificate_url, status, notes");

      if (certError) throw certError;

      // Create a certificate lookup map
      const certMap = new Map<string, any>();
      (certificates || []).forEach((cert: any) => {
        certMap.set(`${cert.student_id}-${cert.course_id}`, cert);
      });

      // Transform into flat list
      const studentList: EnrolledStudent[] = (enrollments || []).map((e: any) => {
        const cert = certMap.get(`${e.student_id}-${e.course_id}`);
        return {
          enrollment_id: e.id,
          student_id: e.student_id,
          student_name: e.profiles?.full_name || "Unknown",
          student_email: e.profiles?.email || "",
          course_id: e.course_id,
          course_title: (e.courses as any)?.title || "Unknown Course",
          teacher_name: (e.courses as any)?.profiles?.full_name || "Unknown",
          enrolled_at: e.enrolled_at,
          certificate_id: cert?.id || null,
          certificate_status: cert?.status || null,
          certificate_url: cert?.certificate_url || null,
          certificate_notes: cert?.notes || null,
        };
      });

      setStudents(studentList);

      const { data: coursesData } = await supabase.from("courses").select("id, title").order("title");
      setCourses(coursesData || []);
    } catch (error) {
      console.error("Error:", error);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const filterStudents = () => {
    let filtered = students;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter((s) =>
        s.student_name?.toLowerCase().includes(q) ||
        s.student_email?.toLowerCase().includes(q) ||
        s.course_title?.toLowerCase().includes(q)
      );
    }
    if (selectedCourse !== "all") filtered = filtered.filter((s) => s.course_id === selectedCourse);
    if (statusFilter === "none") filtered = filtered.filter((s) => !s.certificate_status);
    else if (statusFilter === "approved") filtered = filtered.filter((s) => s.certificate_status === "approved");
    setFilteredStudents(filtered);
  };

  const handleUploadClick = (student: EnrolledStudent) => {
    setSelectedStudent(student);
    setCertificateUrl(student.certificate_url || "");
    setNotes(student.certificate_notes || "");
    setUploadedFileName("");
    setShowUploadDialog(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedStudent) return;

    // Validate file type
    const validTypes = ["application/pdf", "image/png", "image/jpeg", "image/jpg"];
    if (!validTypes.includes(file.type)) {
      toast.error("Please upload a PDF or image file (PNG, JPG)");
      return;
    }

    // Max 10MB
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File must be under 10MB");
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${selectedStudent.student_id}_${selectedStudent.course_id}_${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("certificates")
        .upload(fileName, file, { cacheControl: "3600", upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("certificates")
        .getPublicUrl(fileName);

      setCertificateUrl(publicUrl);
      setUploadedFileName(file.name);
      toast.success("Certificate uploaded!");
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const isUpdate = selectedStudent?.certificate_status === "approved";
  const note = notes.trim() || null;
  // Changing only the note must not re-issue the certificate or move its dates.
  const noteOnly = isUpdate && certificateUrl.trim() === (selectedStudent?.certificate_url || "") && note !== (selectedStudent?.certificate_notes || null);

  const handleIssueCertificate = async () => {
    if (!selectedStudent || (!noteOnly && !certificateUrl.trim())) {
      toast.error("Please upload or provide a certificate URL");
      return;
    }
    setProcessing(true);
    try {
      if (noteOnly) {
        const { error } = await supabase.from("certificates").update({ notes: note }).eq("id", selectedStudent.certificate_id!);
        if (error) throw error;
      } else if (selectedStudent.certificate_id) {
        // Update existing certificate
        const { error } = await supabase
          .from("certificates")
          .update({
            certificate_url: certificateUrl.trim(),
            status: "approved",
            approved_at: new Date().toISOString(),
            completion_date: new Date().toISOString(),
            notes: note,
          })
          .eq("id", selectedStudent.certificate_id);
        if (error) throw error;
      } else {
        // Insert new certificate
        const { error } = await supabase
          .from("certificates")
          .insert({
            student_id: selectedStudent.student_id,
            course_id: selectedStudent.course_id,
            certificate_url: certificateUrl.trim(),
            status: "approved",
            approved_at: new Date().toISOString(),
            completion_date: new Date().toISOString(),
            notes: note,
          });
        if (error) throw error;
      }

      toast.success(noteOnly ? "Note saved" : "Certificate issued successfully!");
      setShowUploadDialog(false);
      setSelectedStudent(null);
      setCertificateUrl("");
      setNotes("");
      setUploadedFileName("");
      fetchData();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error(error.message || "Failed to issue certificate");
    } finally {
      setProcessing(false);
    }
  };

  const exportToExcel = () => {
    const data = filteredStudents.map((s) => ({
      "Student": s.student_name,
      "Email": s.student_email,
      "Course": s.course_title,
      "Teacher": s.teacher_name,
      "Enrolled": s.enrolled_at ? new Date(s.enrolled_at).toLocaleDateString() : "",
      "Certificate Status": s.certificate_status || "Not Issued",
      "Certificate URL": s.certificate_url || "",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, "students_certificates.xlsx");
    toast.success("Exported!");
  };

  if (loading) return <AppShell role="admin"><PageSkeleton /></AppShell>;

  const issuedCount = students.filter((s) => s.certificate_status === "approved").length;
  return (
    <AppShell role="admin">
      <PageHeader
        title="Certificates"
        description="Issue a certificate to anyone enrolled in a course."
        actions={<Button variant="outline" onClick={exportToExcel} disabled={!filteredStudents.length}><FileSpreadsheet />Export to Excel</Button>}
      />

      <StatStrip stats={[
        { label: "Enrolments", value: students.length, onClick: () => setStatusFilter("all") },
        { label: "Certificates issued", value: issuedCount, onClick: () => setStatusFilter("approved") },
        { label: "Not issued yet", value: students.length - issuedCount, onClick: () => setStatusFilter("none") },
      ]} />

      <Toolbar>
        <SearchField placeholder="Search by student or course" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
        <Select value={selectedCourse} onValueChange={setSelectedCourse}>
          <SelectTrigger className="w-full sm:w-64" aria-label="Course"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All courses</SelectItem>
            {courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Certificate"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="none">Not issued</SelectItem>
            <SelectItem value="approved">Issued</SelectItem>
          </SelectContent>
        </Select>
      </Toolbar>

      <Panel flush>
        {filteredStudents.length === 0 ? (
          <EmptyState bare icon={Award} title="No students found" description="Try another name, course or status." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Enrolled</TableHead>
                <TableHead>Certificate</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.map((s) => {
                const issued = s.certificate_status === "approved";
                return (
                  <TableRow key={s.enrollment_id}>
                    <TableCell><Person name={s.student_name} detail={s.student_email} /></TableCell>
                    <TableCell className="min-w-52">
                      <p className="font-medium text-forest">{s.course_title}</p>
                      <p className="text-meta">{s.teacher_name}</p>
                    </TableCell>
                    <TableCell className="tabular whitespace-nowrap text-muted-foreground">{s.enrolled_at ? format(new Date(s.enrolled_at), "d MMM yyyy") : "–"}</TableCell>
                    <TableCell><StatusPill tone={issued ? "green" : "neutral"}>{issued ? "Issued" : "Not issued"}</StatusPill></TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        {issued && s.certificate_url && (
                          <Button asChild size="sm" variant="ghost">
                            <a href={s.certificate_url} target="_blank" rel="noreferrer">Open<ExternalLink /></a>
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => handleUploadClick(s)}>{issued ? "Replace" : "Issue"}</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{isUpdate ? "Replace certificate" : "Issue certificate"}</DialogTitle>
            <DialogDescription>{selectedStudent?.course_title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <Person name={selectedStudent?.student_name} detail={selectedStudent?.student_email} size="md" />

            <input ref={fileInputRef} type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handleFileUpload} className="hidden" />
            {uploadedFileName && !uploading ? (
              <div className="flex items-center gap-3 rounded-lg border bg-leaf/50 px-4 py-3">
                <CheckCircle className="h-5 w-5 shrink-0 text-success" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-forest">{uploadedFileName}</span>
                <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Remove file" onClick={() => { setUploadedFileName(""); setCertificateUrl(""); }}><X /></Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex w-full flex-col items-center rounded-lg border border-dashed border-eucalyptus/60 px-6 py-7 text-center transition-colors hover:border-forest hover:bg-leaf/50 disabled:opacity-60"
              >
                <Upload className="mb-2.5 h-5 w-5 text-eucalyptus" aria-hidden />
                <span className="text-sm font-semibold text-forest">{uploading ? "Uploading..." : "Choose a certificate file"}</span>
                <span className="mt-0.5 text-meta">PDF, PNG or JPG, up to 10 MB</span>
              </button>
            )}

            <Field label="Or paste a link" htmlFor="certificate-url">
              <Input id="certificate-url" placeholder="https://" value={certificateUrl} onChange={(event) => setCertificateUrl(event.target.value)} />
            </Field>
            <Field label="Notes (optional)" htmlFor="certificate-notes">
              <Textarea id="certificate-notes" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUploadDialog(false)}>Cancel</Button>
            <Button onClick={handleIssueCertificate} disabled={processing || uploading || (!noteOnly && !certificateUrl.trim())}>
              {processing ? "Saving..." : noteOnly ? "Save note" : isUpdate ? "Replace certificate" : "Issue certificate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
