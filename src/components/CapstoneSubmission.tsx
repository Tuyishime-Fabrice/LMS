import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Check, FileText, Link2, Plus, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ConfirmDialog } from "@/components/shell/ConfirmDialog";
import { Field, Panel, SkeletonBlock, StatusPill } from "@/components/shell/page";
import { resolveLessonFileUrl } from "@/features/learning/api";
import { PdfReader } from "@/features/learning/PdfReader";
import {
  NON_MEDIA_FILE_HELP_TEXT,
  isViewableSubmissionFile,
  sanitizeFileName,
  validateSubmissionFile,
} from "@/lib/submissionFiles";

interface CapstoneProject {
  id: string;
  title: string;
  description: string;
  instructions: string;
  requirements: string[];
  due_date: string | null;
  file_url?: string | null;
}

interface CapstoneSubmissionProps {
  capstoneProject: CapstoneProject;
  studentId: string;
}

export function CapstoneSubmission({ capstoneProject, studentId }: CapstoneSubmissionProps) {
  const [projectLinks, setProjectLinks] = useState<string[]>([""]);
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const brief = useQuery({
    queryKey: ["capstone-brief", capstoneProject.id, capstoneProject.file_url],
    enabled: Boolean(capstoneProject.file_url),
    queryFn: () => resolveLessonFileUrl(capstoneProject.file_url),
    staleTime: 50 * 60_000,
  });
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submissionFileUrl, setSubmissionFileUrl] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchSubmission();
  }, [capstoneProject.id, studentId]);

  const fetchSubmission = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("capstone_submissions")
        .select("*")
        .eq("capstone_project_id", capstoneProject.id)
        .eq("student_id", studentId)
        .single();

      if (data) {
        setSubmission(data);
        setProjectLinks(data.project_links || [""]);
        setDescription(data.description || "");
        setSubmissionFileUrl(data.file_url || null);
      }
    } catch (error) {
      // No submission yet
    } finally {
      setLoading(false);
    }
  };

  const addLink = () => {
    setProjectLinks([...projectLinks, ""]);
  };

  const updateLink = (index: number, value: string) => {
    const newLinks = [...projectLinks];
    newLinks[index] = value;
    setProjectLinks(newLinks);
  };

  const removeLink = (index: number) => {
    setProjectLinks(projectLinks.filter((_, i) => i !== index));
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateSubmissionFile(file);
    if (!validation.valid) {
      toast.error(validation.error || "This file cannot be uploaded.");
      event.target.value = "";
      return;
    }

    setUploadingDoc(true);
    try {
      const fileName = `${Date.now()}-${sanitizeFileName(file.name)}`;
      const filePath = `capstone-submissions/${studentId}/${fileName}`;

      const { data, error } = await supabase.storage
        .from("lesson-files")
        .upload(filePath, file, { cacheControl: "3600", upsert: false });

      if (error) throw error;

      setSubmissionFileUrl(data.path);
      toast.success(`File "${file.name}" uploaded successfully`);
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload file");
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleSubmit = async () => {
    const validLinks = projectLinks.filter(link => link.trim() !== "");
    
    if (validLinks.length === 0 && !submissionFileUrl) {
      toast.error("Please add at least one project link or upload a document");
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from("capstone_submissions")
        .upsert({
          capstone_project_id: capstoneProject.id,
          student_id: studentId,
          project_links: validLinks,
          description: description,
          file_url: submissionFileUrl || null,
          submitted_at: new Date().toISOString(),
        }, {
          onConflict: "capstone_project_id,student_id",
        });

      if (error) throw error;

      toast.success("Capstone project submitted successfully!");
      fetchSubmission();
    } catch (error) {
      console.error("Error submitting capstone:", error);
      toast.error("Failed to submit project");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSubmission = async () => {
    if (!submission) return;
    setDeleting(true);
    try {
      // Delete the file from storage if it exists
      if (submission.file_url && !submission.file_url.startsWith('http')) {
        const path = submission.file_url.replace(/^\/+/, '').replace(/^lesson-files\//, '');
        await supabase.storage.from('lesson-files').remove([path]);
      }

      const { error } = await supabase
        .from('capstone_submissions')
        .delete()
        .eq('id', submission.id);

      if (error) throw error;

      // Reset form state
      setSubmission(null);
      setProjectLinks([""]);
      setDescription("");
      setSubmissionFileUrl(null);
      toast.success('Submission deleted. You can now submit a new project.');
    } catch (error) {
      console.error('Error deleting submission:', error);
      toast.error('Failed to delete submission');
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadSubmittedFile = async () => {
    const url = await resolveLessonFileUrl(submission?.file_url);
    if (url) window.open(url, "_blank");
  };

  const handlePreviewSubmittedFile = async () => {
    const url = await resolveLessonFileUrl(submission?.file_url);
    if (url) window.open(`https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`, "_blank");
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <SkeletonBlock className="h-64 rounded-xl" />
        <SkeletonBlock className="h-80 rounded-xl" />
      </div>
    );
  }

  const graded = submission && submission.grade !== null;

  return (
    <div className="space-y-6">
      <Panel
        title="Project brief"
        description={capstoneProject.due_date ? `Due ${format(new Date(capstoneProject.due_date), "d MMMM yyyy")}` : undefined}
        bodyClassName="space-y-6"
      >
        <div className="max-w-[68ch] space-y-6">
          {capstoneProject.description && <p className="text-[0.9375rem] leading-7 text-foreground/90">{capstoneProject.description}</p>}
          {capstoneProject.instructions && (
            <div>
              <h3 className="text-card-title">Instructions</h3>
              <p className="mt-2 whitespace-pre-wrap text-[0.9375rem] leading-7 text-foreground/90">{capstoneProject.instructions}</p>
            </div>
          )}
          {capstoneProject.requirements.length > 0 && (
            <div>
              <h3 className="text-card-title">What to hand in</h3>
              <ul className="mt-3 space-y-2.5">
                {capstoneProject.requirements.map((requirement, index) => (
                  <li key={index} className="flex gap-3 text-[0.9375rem] leading-6 text-foreground/90">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-eucalyptus" aria-hidden />
                    {requirement}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {brief.data && (
          <div>
            <h3 className="text-card-title mb-3">Attached document</h3>
            <PdfReader src={brief.data} title={`${capstoneProject.title} brief`} />
          </div>
        )}
      </Panel>

      {submission && (
        <Panel
          title="Your submission"
          description={`Sent ${format(new Date(submission.submitted_at), "d MMMM yyyy, HH:mm")}`}
          action={graded
            ? <StatusPill tone="green" icon={Check}>Grade {submission.grade}/100</StatusPill>
            : <StatusPill tone="amber">Waiting for review</StatusPill>}
          bodyClassName="space-y-6"
        >
          {submission.feedback && (
            <div className="rounded-lg bg-leaf px-4 py-3.5">
              <h3 className="text-sm font-semibold text-forest">Feedback from your teacher</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-foreground/90">{submission.feedback}</p>
            </div>
          )}

          {(submission.project_links?.length > 0 || submission.file_url) && (
            <ul className="divide-y rounded-lg border">
              {(submission.project_links || []).map((link: string, index: number) => (
                <li key={index} className="flex items-center gap-3 px-4 py-3">
                  <Link2 className="h-[1.125rem] w-[1.125rem] shrink-0 text-eucalyptus" aria-hidden />
                  <a href={link.startsWith("http") ? link : `https://${link}`} target="_blank" rel="noopener noreferrer" className="link min-w-0 truncate text-sm">{link}</a>
                </li>
              ))}
              {submission.file_url && (
                <li className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <FileText className="h-[1.125rem] w-[1.125rem] shrink-0 text-eucalyptus" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-forest">{submission.file_url.split("/").pop()}</span>
                  <Button size="sm" variant="ghost" onClick={handlePreviewSubmittedFile} disabled={!isViewableSubmissionFile(submission.file_url)}>Preview</Button>
                  <Button size="sm" variant="ghost" onClick={handleDownloadSubmittedFile}>Download</Button>
                </li>
              )}
            </ul>
          )}

          {submission.description && (
            <div>
              <h3 className="text-card-title">Your notes</h3>
              <p className="mt-1.5 max-w-[68ch] whitespace-pre-wrap text-sm leading-6 text-foreground/90">{submission.description}</p>
            </div>
          )}

          <ConfirmDialog
            title="Delete your submission?"
            description="Your links, uploaded file, grade and feedback are deleted. You can then submit again."
            confirmLabel="Delete submission"
            onConfirm={handleDeleteSubmission}
          >
            <Button variant="destructiveOutline" size="sm" disabled={deleting}><Trash2 />{deleting ? "Deleting..." : "Delete and start over"}</Button>
          </ConfirmDialog>
        </Panel>
      )}

      <Panel
        title={submission ? "Update your submission" : "Submit your project"}
        description="Check that each link opens for someone who is not signed in. You can update your work until it is reviewed."
      >
        <form onSubmit={(event) => { event.preventDefault(); void handleSubmit(); }} className="space-y-6">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-forest">Project links</legend>
            <div className="space-y-2">
              {projectLinks.map((link, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={link}
                    onChange={(event) => updateLink(index, event.target.value)}
                    aria-label={`Project link ${index + 1}`}
                    placeholder="https://github.com/username/project"
                  />
                  {projectLinks.length > 1 && (
                    <Button type="button" size="icon" variant="ghost" aria-label={`Remove link ${index + 1}`} onClick={() => removeLink(index)}><Trash2 /></Button>
                  )}
                </div>
              ))}
            </div>
            <Button type="button" size="sm" variant="ghost" className="-ml-2 mt-2" onClick={addLink}><Plus />Add another link</Button>
          </fieldset>

          <Field label="Document (optional)" htmlFor={`capstone-file-${capstoneProject.id}`} hint={NON_MEDIA_FILE_HELP_TEXT}>
            <Input id={`capstone-file-${capstoneProject.id}`} type="file" onChange={handleFileUpload} disabled={uploadingDoc} />
          </Field>
          {(uploadingDoc || submissionFileUrl) && (
            <p className="!mt-3 flex items-center gap-2 text-sm text-slate-green" role="status">
              {uploadingDoc ? "Uploading..." : (
                <>
                  <Check className="h-4 w-4 text-success" aria-hidden />
                  <span className="min-w-0 truncate">{submissionFileUrl?.split("/").pop()}</span>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setSubmissionFileUrl(null)}>Remove</Button>
                </>
              )}
            </p>
          )}

          <Field label="Notes" htmlFor={`capstone-notes-${capstoneProject.id}`}>
            <Textarea
              id={`capstone-notes-${capstoneProject.id}`}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What did you build, what was difficult and what did you learn?"
              rows={6}
            />
          </Field>

          <Button type="submit" size="lg" disabled={isSubmitting || uploadingDoc}>
            {isSubmitting ? "Sending..." : submission ? "Update submission" : "Submit project"}
          </Button>
        </form>
      </Panel>
    </div>
  );
}
