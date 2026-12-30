import { useState, useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AppShell } from "@/components/shell/AppShell";
import { DialogFooter } from "@/components/ui/dialog";
import { PhotoField } from "@/components/admin/PhotoField";
import { TagField } from "@/components/admin/TagField";
import { EmptyState, Field, PageHeader, PageSkeleton, Panel, Person, StatStrip } from "@/components/shell/page";

type ExhibitionProject = {
  id: string;
  student_name: string;
  student_image_url: string | null;
  course_name: string;
  project_title: string;
  project_description: string;
  course_score: number;
  achievements: string[];
  technologies: string[];
  project_link: string | null;
  is_featured: boolean;
  display_order: number;
  created_at: string;
  // Capstone Framework Fields
  problem_definition: string | null;
  data_evidence: string | null;
  tools_methods: string | null;
  analysis: string | null;
  recommendations: string | null;
};

const AdminExhibition = () => {
  const [projects, setProjects] = useState<ExhibitionProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ExhibitionProject | null>(null);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    student_name: "",
    student_image_url: "",
    course_name: "",
    project_title: "",
    project_description: "",
    course_score: 0,
    achievements: [] as string[],
    technologies: [] as string[],
    project_link: "",
    is_featured: false,
    display_order: 0,
    // Capstone Framework Fields
    problem_definition: "",
    data_evidence: "",
    tools_methods: "",
    analysis: "",
    recommendations: "",
  });
  const [newAchievement, setNewAchievement] = useState("");
  const [newTechnology, setNewTechnology] = useState("");

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const { data, error } = await supabase
        .from("exhibition_projects")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      setProjects(data || []);
    } catch (error: any) {
      console.error("Error fetching projects:", error);
      toast.error("Failed to load exhibition projects");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    setUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `student-images/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("exhibition-images")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("exhibition-images")
        .getPublicUrl(filePath);

      setFormData({ ...formData, student_image_url: publicUrl });
      toast.success("Image uploaded successfully");
    } catch (error: any) {
      console.error("Error uploading image:", error);
      toast.error("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.student_name || !formData.project_title || !formData.course_name) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      if (selectedProject) {
        const { error } = await supabase
          .from("exhibition_projects")
          .update({
            student_name: formData.student_name,
            student_image_url: formData.student_image_url || null,
            course_name: formData.course_name,
            project_title: formData.project_title,
            project_description: formData.project_description,
            course_score: formData.course_score,
            achievements: formData.achievements,
            technologies: formData.technologies,
            project_link: formData.project_link || null,
            is_featured: formData.is_featured,
            display_order: formData.display_order,
          })
          .eq("id", selectedProject.id);

        if (error) throw error;
        toast.success("Project updated successfully");
      } else {
        const { error } = await supabase
          .from("exhibition_projects")
          .insert({
            student_name: formData.student_name,
            student_image_url: formData.student_image_url || null,
            course_name: formData.course_name,
            project_title: formData.project_title,
            project_description: formData.project_description,
            course_score: formData.course_score,
            achievements: formData.achievements,
            technologies: formData.technologies,
            project_link: formData.project_link || null,
            is_featured: formData.is_featured,
            display_order: formData.display_order,
            problem_definition: formData.problem_definition || null,
            data_evidence: formData.data_evidence || null,
            tools_methods: formData.tools_methods || null,
            analysis: formData.analysis || null,
            recommendations: formData.recommendations || null,
          });

        if (error) throw error;
        toast.success("Project added successfully");
      }

      setDialogOpen(false);
      resetForm();
      fetchProjects();
    } catch (error: any) {
      console.error("Error saving project:", error);
      toast.error("Failed to save project");
    }
  };

  const handleDelete = async () => {
    if (!selectedProject) return;

    try {
      const { error } = await supabase
        .from("exhibition_projects")
        .delete()
        .eq("id", selectedProject.id);

      if (error) throw error;
      toast.success("Project deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedProject(null);
      fetchProjects();
    } catch (error: any) {
      console.error("Error deleting project:", error);
      toast.error("Failed to delete project");
    }
  };

  const toggleFeatured = async (project: ExhibitionProject) => {
    try {
      const { error } = await supabase
        .from("exhibition_projects")
        .update({ is_featured: !project.is_featured })
        .eq("id", project.id);

      if (error) throw error;
      toast.success(project.is_featured ? "Removed from landing page" : "Added to landing page");
      fetchProjects();
    } catch (error: any) {
      toast.error("Failed to update featured status");
    }
  };

  const resetForm = () => {
    setFormData({
      student_name: "",
      student_image_url: "",
      course_name: "",
      project_title: "",
      project_description: "",
      course_score: 0,
      achievements: [],
      technologies: [],
      project_link: "",
      is_featured: false,
      display_order: 0,
      problem_definition: "",
      data_evidence: "",
      tools_methods: "",
      analysis: "",
      recommendations: "",
    });
    setSelectedProject(null);
    setNewAchievement("");
    setNewTechnology("");
  };

  const openEditDialog = (project: ExhibitionProject) => {
    setSelectedProject(project);
    setFormData({
      student_name: project.student_name,
      student_image_url: project.student_image_url || "",
      course_name: project.course_name,
      project_title: project.project_title,
      project_description: project.project_description,
      course_score: project.course_score,
      achievements: project.achievements || [],
      technologies: project.technologies || [],
      project_link: project.project_link || "",
      is_featured: project.is_featured,
      display_order: project.display_order,
      problem_definition: project.problem_definition || "",
      data_evidence: project.data_evidence || "",
      tools_methods: project.tools_methods || "",
      analysis: project.analysis || "",
      recommendations: project.recommendations || "",
    });
    setDialogOpen(true);
  };

  const addAchievement = () => {
    if (newAchievement.trim()) {
      setFormData({
        ...formData,
        achievements: [...formData.achievements, newAchievement.trim()],
      });
      setNewAchievement("");
    }
  };

  const removeAchievement = (index: number) => {
    setFormData({
      ...formData,
      achievements: formData.achievements.filter((_, i) => i !== index),
    });
  };

  const addTechnology = () => {
    if (newTechnology.trim()) {
      setFormData({
        ...formData,
        technologies: [...formData.technologies, newTechnology.trim()],
      });
      setNewTechnology("");
    }
  };

  const removeTechnology = (index: number) => {
    setFormData({
      ...formData,
      technologies: formData.technologies.filter((_, i) => i !== index),
    });
  };


  if (loading) return <AppShell role="admin"><PageSkeleton /></AppShell>;

  const update = (patch: Partial<typeof formData>) => setFormData((current) => ({ ...current, ...patch }));
  const addButton = <Button onClick={() => { resetForm(); setDialogOpen(true); }}><Plus />Add project</Button>;

  return (
    <AppShell role="admin">
      <PageHeader title="Exhibition" description="Student projects shown on the website." actions={addButton} />

      <StatStrip stats={[
        { label: "Projects", value: projects.length },
        { label: "On the landing page", value: projects.filter((project) => project.is_featured).length },
        { label: "With a photo", value: projects.filter((project) => project.student_image_url).length },
      ]} />

      {projects.length === 0 ? (
        <EmptyState icon={Trophy} title="No projects yet" description="Add the first capstone project to show visitors what students build." action={addButton} />
      ) : (
        <Panel flush>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Student</TableHead>
                <TableHead className="text-right">Score</TableHead>
                <TableHead>Landing page</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell className="min-w-72">
                    <p className="font-semibold text-forest">{project.project_title}</p>
                    <p className="line-clamp-1 max-w-md text-meta">{project.project_description}</p>
                  </TableCell>
                  <TableCell className="min-w-52"><Person name={project.student_name} detail={project.course_name} src={project.student_image_url} /></TableCell>
                  <TableCell className="tabular text-right font-semibold text-forest">{project.course_score}%</TableCell>
                  <TableCell><Switch checked={project.is_featured} onCheckedChange={() => toggleFeatured(project)} aria-label={`Show ${project.project_title} on the landing page`} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => openEditDialog(project)} aria-label={`Edit ${project.project_title}`}><Pencil /></Button>
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" onClick={() => { setSelectedProject(project); setDeleteDialogOpen(true); }} aria-label={`Delete ${project.project_title}`}><Trash2 /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedProject ? "Edit project" : "Add project"}</DialogTitle>
            <DialogDescription>Visitors see this in the exhibition.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5">
            <PhotoField id="project-photo" src={formData.student_image_url} uploading={uploading} onUpload={handleImageUpload} onRemove={() => update({ student_image_url: "" })} />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Student name" htmlFor="student_name" required>
                <Input id="student_name" required value={formData.student_name} onChange={(event) => update({ student_name: event.target.value })} />
              </Field>
              <Field label="Course" htmlFor="course_name" required>
                <Input id="course_name" required value={formData.course_name} onChange={(event) => update({ course_name: event.target.value })} />
              </Field>
            </div>
            <Field label="Project title" htmlFor="project_title" required>
              <Input id="project_title" required value={formData.project_title} onChange={(event) => update({ project_title: event.target.value })} />
            </Field>
            <Field label="Description" htmlFor="project_description" required>
              <Textarea id="project_description" rows={4} required value={formData.project_description} onChange={(event) => update({ project_description: event.target.value })} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
              <Field label="Score (%)" htmlFor="course_score">
                <Input id="course_score" type="number" min="0" max="100" value={formData.course_score} onChange={(event) => update({ course_score: parseInt(event.target.value) || 0 })} />
              </Field>
              <Field label="Project link" htmlFor="project_link">
                <Input id="project_link" placeholder="https://" value={formData.project_link} onChange={(event) => update({ project_link: event.target.value })} />
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <TagField id="technologies" label="Technologies" placeholder="e.g. Power BI" items={formData.technologies} draft={newTechnology} onDraftChange={setNewTechnology} onAdd={addTechnology} onRemove={removeTechnology} />
              <TagField id="achievements" label="Achievements" placeholder="e.g. Best in cohort" items={formData.achievements} draft={newAchievement} onDraftChange={setNewAchievement} onAdd={addAchievement} onRemove={removeAchievement} />
            </div>

            <div className="space-y-5 border-t pt-5">
              <div>
                <h3 className="text-card-title">Capstone framework</h3>
                <p className="mt-0.5 text-sm leading-6 text-muted-foreground">The five steps every capstone follows.</p>
              </div>
              {capstoneSteps.map((step, index) => (
                <Field key={step.key} label={`${index + 1}. ${step.label}`} htmlFor={step.key}>
                  <Textarea id={step.key} rows={2} placeholder={step.question} value={formData[step.key]} onChange={(event) => update({ [step.key]: event.target.value })} />
                </Field>
              ))}
            </div>
            <div className="flex flex-col gap-4 rounded-lg border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-forest">
                <Switch checked={formData.is_featured} onCheckedChange={(checked) => update({ is_featured: checked })} />
                Show on the landing page
              </label>
              <label className="flex items-center gap-3 text-sm text-muted-foreground">
                Position
                <Input type="number" min="0" className="h-9 w-20" value={formData.display_order} onChange={(event) => update({ display_order: parseInt(event.target.value) || 0 })} />
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">{selectedProject ? "Save changes" : "Add project"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this project?</AlertDialogTitle>
            <AlertDialogDescription>"{selectedProject?.project_title}" is removed from the exhibition. This cannot be undone.</AlertDialogDescription>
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

const capstoneSteps = [
  { key: "problem_definition", label: "Problem definition", question: "What problem does this project address?" },
  { key: "data_evidence", label: "Data and evidence", question: "What data was collected, and how?" },
  { key: "tools_methods", label: "Tools and methods", question: "Which tools and methods were used?" },
  { key: "analysis", label: "Analysis", question: "What did the analysis show?" },
  { key: "recommendations", label: "Recommendations", question: "What should be done as a result?" },
] as const;

export default AdminExhibition;
