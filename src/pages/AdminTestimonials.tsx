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
import { Plus, Pencil, Trash2, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AppShell } from "@/components/shell/AppShell";
import { cn } from "@/lib/utils";
import { MessageSquareQuote } from "lucide-react";
import { DialogFooter } from "@/components/ui/dialog";
import { PhotoField } from "@/components/admin/PhotoField";
import { EmptyState, Field, PageHeader, PageSkeleton, Panel, Person, StatStrip } from "@/components/shell/page";

type Testimonial = {
  id: string;
  student_name: string;
  student_image_url: string | null;
  testimonial_text: string;
  rating: number;
  course_name: string | null;
  profession: string | null;
  programs_participated: string | null;
  career_impact: string | null;
  is_featured: boolean;
  display_order: number;
  created_at: string;
};

const AdminTestimonials = () => {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTestimonial, setSelectedTestimonial] = useState<Testimonial | null>(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    student_name: "",
    student_image_url: "",
    testimonial_text: "",
    rating: 5,
    course_name: "",
    profession: "",
    programs_participated: "",
    career_impact: "",
    is_featured: true,
    display_order: 0,
  });

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const fetchTestimonials = async () => {
    try {
      const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      setTestimonials(data || []);
    } catch (error) {
      console.error("Error fetching testimonials:", error);
      toast.error("Failed to load testimonials");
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
        .from("testimonial-images")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("testimonial-images")
        .getPublicUrl(filePath);

      setFormData({ ...formData, student_image_url: publicUrl });
      toast.success("Image uploaded successfully");
    } catch (error) {
      console.error("Error uploading image:", error);
      toast.error("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.student_name || !formData.testimonial_text) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      if (selectedTestimonial) {
        const { error } = await supabase
          .from("testimonials")
          .update({
            student_name: formData.student_name,
            student_image_url: formData.student_image_url || null,
            testimonial_text: formData.testimonial_text,
            rating: formData.rating,
            course_name: formData.course_name || null,
            profession: formData.profession || null,
            programs_participated: formData.programs_participated || null,
            career_impact: formData.career_impact || null,
            is_featured: formData.is_featured,
            display_order: formData.display_order,
          })
          .eq("id", selectedTestimonial.id);

        if (error) throw error;
        toast.success("Testimonial updated successfully");
      } else {
        const { error } = await supabase
          .from("testimonials")
          .insert({
            student_name: formData.student_name,
            student_image_url: formData.student_image_url || null,
            testimonial_text: formData.testimonial_text,
            rating: formData.rating,
            course_name: formData.course_name || null,
            profession: formData.profession || null,
            programs_participated: formData.programs_participated || null,
            career_impact: formData.career_impact || null,
            is_featured: formData.is_featured,
            display_order: formData.display_order,
          });

        if (error) throw error;
        toast.success("Testimonial added successfully");
      }

      setDialogOpen(false);
      resetForm();
      fetchTestimonials();
    } catch (error) {
      console.error("Error saving testimonial:", error);
      toast.error("Failed to save testimonial");
    }
  };

  const handleDelete = async () => {
    if (!selectedTestimonial) return;

    try {
      const { error } = await supabase
        .from("testimonials")
        .delete()
        .eq("id", selectedTestimonial.id);

      if (error) throw error;
      toast.success("Testimonial deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedTestimonial(null);
      fetchTestimonials();
    } catch (error) {
      console.error("Error deleting testimonial:", error);
      toast.error("Failed to delete testimonial");
    }
  };

  const toggleFeatured = async (testimonial: Testimonial) => {
    try {
      const { error } = await supabase
        .from("testimonials")
        .update({ is_featured: !testimonial.is_featured })
        .eq("id", testimonial.id);

      if (error) throw error;
      toast.success(testimonial.is_featured ? "Hidden from landing page" : "Shown on landing page");
      fetchTestimonials();
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const resetForm = () => {
    setFormData({
      student_name: "",
      student_image_url: "",
      testimonial_text: "",
      rating: 5,
      course_name: "",
      profession: "",
      programs_participated: "",
      career_impact: "",
      is_featured: true,
      display_order: 0,
    });
    setSelectedTestimonial(null);
  };

  const openEditDialog = (testimonial: Testimonial) => {
    setSelectedTestimonial(testimonial);
    setFormData({
      student_name: testimonial.student_name,
      student_image_url: testimonial.student_image_url || "",
      testimonial_text: testimonial.testimonial_text,
      rating: testimonial.rating,
      course_name: testimonial.course_name || "",
      profession: testimonial.profession || "",
      programs_participated: testimonial.programs_participated || "",
      career_impact: testimonial.career_impact || "",
      is_featured: testimonial.is_featured,
      display_order: testimonial.display_order,
    });
    setDialogOpen(true);
  };


  if (loading) return <AppShell role="admin"><PageSkeleton /></AppShell>;

  const update = (patch: Partial<typeof formData>) => setFormData((current) => ({ ...current, ...patch }));
  const addButton = <Button onClick={() => { resetForm(); setDialogOpen(true); }}><Plus />Add testimonial</Button>;

  return (
    <AppShell role="admin">
      <PageHeader title="Testimonials" description="What graduates say, shown on the landing page." actions={addButton} />

      <StatStrip stats={[
        { label: "Testimonials", value: testimonials.length },
        { label: "On the landing page", value: testimonials.filter((item) => item.is_featured).length },
        { label: "With a photo", value: testimonials.filter((item) => item.student_image_url).length },
      ]} />

      {testimonials.length === 0 ? (
        <EmptyState icon={MessageSquareQuote} title="No testimonials yet" description="Add a graduate's own words to show on the landing page." action={addButton} />
      ) : (
        <Panel flush>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Graduate</TableHead>
                <TableHead>Quote</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Landing page</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {testimonials.map((testimonial) => (
                <TableRow key={testimonial.id}>
                  <TableCell className="min-w-60"><Person name={testimonial.student_name} detail={testimonial.profession || testimonial.course_name} src={testimonial.student_image_url} /></TableCell>
                  <TableCell className="min-w-72">
                    <p className="line-clamp-2 max-w-lg leading-6">{testimonial.testimonial_text}</p>
                    {testimonial.programs_participated && <p className="mt-0.5 text-meta">{testimonial.programs_participated}</p>}
                  </TableCell>
                  <TableCell><Rating value={testimonial.rating} /></TableCell>
                  <TableCell><Switch checked={testimonial.is_featured} onCheckedChange={() => toggleFeatured(testimonial)} aria-label={`Show ${testimonial.student_name} on the landing page`} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => openEditDialog(testimonial)} aria-label={`Edit ${testimonial.student_name}`}><Pencil /></Button>
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" onClick={() => { setSelectedTestimonial(testimonial); setDeleteDialogOpen(true); }} aria-label={`Delete ${testimonial.student_name}`}><Trash2 /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{selectedTestimonial ? "Edit testimonial" : "Add testimonial"}</DialogTitle>
            <DialogDescription>Use the graduate's own words, with their permission.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5">
            <PhotoField id="testimonial-photo" src={formData.student_image_url} uploading={uploading} onUpload={handleImageUpload} onRemove={() => update({ student_image_url: "" })} />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name" htmlFor="student_name" required>
                <Input id="student_name" required value={formData.student_name} onChange={(event) => update({ student_name: event.target.value })} />
              </Field>
              <Field label="Profession" htmlFor="profession">
                <Input id="profession" placeholder="e.g. Data analyst at a bank" value={formData.profession} onChange={(event) => update({ profession: event.target.value })} />
              </Field>
              <Field label="Course" htmlFor="course_name">
                <Input id="course_name" placeholder="e.g. Data Analytics" value={formData.course_name} onChange={(event) => update({ course_name: event.target.value })} />
              </Field>
              <Field label="Programmes" htmlFor="programs_participated">
                <Input id="programs_participated" placeholder="e.g. Data Analytics, cohort 3" value={formData.programs_participated} onChange={(event) => update({ programs_participated: event.target.value })} />
              </Field>
            </div>
            <Field label="Quote" htmlFor="testimonial_text" required>
              <Textarea id="testimonial_text" rows={4} required value={formData.testimonial_text} onChange={(event) => update({ testimonial_text: event.target.value })} />
            </Field>
            <Field label="Career impact" htmlFor="career_impact">
              <Textarea id="career_impact" rows={3} placeholder="What changed in their work since the programme?" value={formData.career_impact} onChange={(event) => update({ career_impact: event.target.value })} />
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold text-forest">Rating</legend>
              <div className="-ml-1.5 flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" className="rounded-md p-1.5" aria-label={`${star} out of 5`} aria-pressed={star === formData.rating} onClick={() => update({ rating: star })}>
                    <Star className={cn("h-6 w-6 transition-colors", star <= formData.rating ? "fill-warning text-warning" : "text-border")} aria-hidden />
                  </button>
                ))}
              </div>
            </fieldset>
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
              <Button type="submit">{selectedTestimonial ? "Save changes" : "Add testimonial"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this testimonial?</AlertDialogTitle>
            <AlertDialogDescription>The words of {selectedTestimonial?.student_name} are removed from the website. This cannot be undone.</AlertDialogDescription>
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

function Rating({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-1.5 text-sm font-semibold text-forest">
      <Star className="h-4 w-4 fill-warning text-warning" aria-hidden />
      <span className="tabular">{value}<span className="sr-only"> out of 5</span></span>
    </span>
  );
}

export default AdminTestimonials;
