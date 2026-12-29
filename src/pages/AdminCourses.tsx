import { useEffect, useId, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Star, Check, Trash2, Eye, Lock, Pencil } from "lucide-react";
import { Switch } from "@/components/ui/switch";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { BookOpen, MoreHorizontal, Plus, Tag } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  EmptyState, Field, PageHeader, PageSkeleton, Panel, SearchField, SkeletonBlock, StatStrip, StatusPill, Toolbar,
} from "@/components/shell/page";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CourseThumb } from "@/features/learning/CourseThumb";
import { formatPrice } from "@/services/paymentService";

interface Course {
  id: string;
  title: string;
  description: string | null;
  summary: string | null;
  thumbnail_url: string | null;
  approval_status: string;
  is_featured: boolean;
  category: string | null;
  created_at: string;
  price: number;
  is_free: boolean;
  currency: string;
  scholarship_open?: boolean;
  scholarship_slots_max?: number | null;
  scholarship_slots_used?: number;
  early_bird_price?: number | null;
  early_bird_start?: string | null;
  early_bird_end?: string | null;
  early_bird_max_seats?: number | null;
  early_bird_seats_used?: number;
  profiles: {
    full_name: string;
    email: string;
  };
}

const AdminCourses = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [processing, setProcessing] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showChapterDialog, setShowChapterDialog] = useState(false);
  const [selectedCourseForChapters, setSelectedCourseForChapters] = useState<Course | null>(null);
  const [chaptersList, setChaptersList] = useState<Array<{ id: string; title: string; order_index: number; is_preview: boolean; lesson_count: number }>>([]);
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [pricingCourseId, setPricingCourseId] = useState<string | null>(null);
  const [instalmentCourses, setInstalmentCourses] = useState<Set<string>>(new Set());

  useEffect(() => {
    checkAdminAccess();
  }, []);

  useEffect(() => {
    filterCourses();
  }, [courses, searchQuery, statusFilter]);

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

      await fetchCourses();
    } catch (error: any) {
      console.error("Error:", error);
      navigate("/");
    }
  };

  const fetchCourses = async () => {
    try {
      const { data, error } = await supabase
        .from("courses")
        .select(`
          *,
          profiles:teacher_id (
            full_name,
            email
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setCourses(data || []);

      const { data: plans } = await supabase
        .from("course_instalment_plans")
        .select("course_id")
        .eq("is_active", true);
      setInstalmentCourses(new Set((plans || []).map((p) => p.course_id)));
    } catch (error: any) {
      console.error("Error fetching courses:", error);
      toast.error("Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  const filterCourses = () => {
    let filtered = courses;

    if (searchQuery) {
      filtered = filtered.filter(
        (course) =>
          course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          course.profiles?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((course) => course.approval_status === statusFilter);
    }

    setFilteredCourses(filtered);
  };

  const toggleFeatured = async (courseId: string, currentStatus: boolean) => {
    setProcessing(true);
    try {
      const { error } = await supabase
        .from("courses")
        .update({ is_featured: !currentStatus })
        .eq("id", courseId);

      if (error) throw error;

      toast.success(currentStatus ? "Removed from featured" : "Added to featured");
      fetchCourses();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Failed to update course");
    } finally {
      setProcessing(false);
    }
  };

  const approveCourse = async (courseId: string) => {
    setProcessing(true);
    try {
      const { error } = await supabase
        .from("courses")
        .update({ approval_status: "approved" })
        .eq("id", courseId);

      if (error) throw error;

      toast.success("Course approved");
      fetchCourses();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Failed to approve course");
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteClick = (course: Course) => {
    setCourseToDelete(course);
    setShowDeleteDialog(true);
  };

  const confirmDelete = async () => {
    if (!courseToDelete) return;

    setProcessing(true);
    try {
      const { error } = await supabase.rpc("admin_delete_course", {
        p_course_id: courseToDelete.id
      });

      if (error) throw error;

      toast.success(`Course "${courseToDelete.title}" has been deleted`);
      setShowDeleteDialog(false);
      setCourseToDelete(null);
      fetchCourses();
    } catch (error: any) {
      console.error("Error deleting course:", error);
      toast.error(error.message || "Failed to delete course");
    } finally {
      setProcessing(false);
    }
  };

  const updatePricing = async (
    courseId: string,
    updates: {
      price?: number;
      is_free?: boolean;
      currency?: string;
      scholarship_open?: boolean;
      scholarship_slots_max?: number | null;
      early_bird_price?: number | null;
      early_bird_start?: string | null;
      early_bird_end?: string | null;
      early_bird_max_seats?: number | null;
    },
  ) => {
    setProcessing(true);
    try {
      const { data, error } = await supabase
        .from("courses")
        .update(updates)
        .eq("id", courseId)
        .select("id");

      if (error) throw error;
      if (!data || data.length === 0) {
        toast.error("Update blocked — check admin permissions (RLS policy may be missing)");
        return;
      }
      toast.success("Pricing updated");
      fetchCourses();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Failed to update pricing");
    } finally {
      setProcessing(false);
    }
  };

  const toggleInstalmentPlan = async (courseId: string, enabled: boolean) => {
    setProcessing(true);
    try {
      if (enabled) {
        const { error } = await supabase.from("course_instalment_plans").upsert(
          {
            course_id: courseId,
            instalment_count: 2,
            deposit_percent: 50,
            is_active: true,
          },
          { onConflict: "course_id" },
        );
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("course_instalment_plans")
          .update({ is_active: false })
          .eq("course_id", courseId);
        if (error) throw error;
      }
      toast.success(enabled ? "Instalment plan enabled" : "Instalment plan disabled");
      fetchCourses();
    } catch (error: any) {
      toast.error(error.message || "Failed to update instalment plan");
    } finally {
      setProcessing(false);
    }
  };

  const openChapterPreviewDialog = async (course: Course) => {
    setSelectedCourseForChapters(course);
    setShowChapterDialog(true);
    setChaptersLoading(true);

    const { data, error } = await supabase
      .from('course_chapters')
      .select('id, title, order_index, is_preview, course_lessons(id)')
      .eq('course_id', course.id)
      .order('order_index');

    if (error) {
      toast.error('Failed to load chapters');
      setChaptersLoading(false);
      return;
    }

    setChaptersList((data || []).map(ch => ({
      id: ch.id,
      title: ch.title,
      order_index: ch.order_index,
      is_preview: ch.is_preview || false,
      lesson_count: (ch.course_lessons || []).length,
    })));
    setChaptersLoading(false);
  };

  const toggleChapterPreview = async (chapterId: string, currentValue: boolean) => {
    const { data, error } = await supabase
      .from('course_chapters')
      .update({ is_preview: !currentValue })
      .eq('id', chapterId)
      .select('id');

    if (error) {
      toast.error('Failed to update chapter');
      return;
    }

    if (!data || data.length === 0) {
      toast.error('Update blocked — run the admin RLS fix migration in Supabase SQL Editor');
      return;
    }

    setChaptersList(prev => prev.map(ch =>
      ch.id === chapterId ? { ...ch, is_preview: !currentValue } : ch
    ));
    toast.success(!currentValue ? 'Chapter set as free preview' : 'Chapter locked behind paywall');
  };

  if (loading) return <AppShell role="admin"><PageSkeleton /></AppShell>;

  const pendingCount = courses.filter((course) => course.approval_status === "pending").length;
  // Read from the list so the dialog follows every saved change.
  const pricingCourse = courses.find((course) => course.id === pricingCourseId) || null;

  return (
    <AppShell role="admin">
      <PageHeader
        title="Courses"
        description="Approve, price and feature every course on the platform."
        actions={<Button onClick={() => navigate("/create-course")}><Plus />Create course</Button>}
      />

      <StatStrip stats={[
        { label: "All courses", value: courses.length, onClick: () => setStatusFilter("all") },
        { label: "Approved", value: courses.filter((course) => course.approval_status === "approved").length, onClick: () => setStatusFilter("approved") },
        { label: "Pending review", value: pendingCount, tone: pendingCount > 0 ? "attention" : "default", onClick: () => setStatusFilter("pending") },
        { label: "Featured", value: courses.filter((course) => course.is_featured).length },
      ]} />

      <Toolbar>
        <SearchField placeholder="Search by course or teacher" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48" aria-label="Status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </Toolbar>

      <Panel flush>
        {filteredCourses.length === 0 ? (
          <EmptyState bare icon={BookOpen} title="No courses match" description="Try another search or status." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Featured</TableHead>
                <TableHead>Created</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCourses.map((course) => {
                const offers = [
                  !course.is_free && course.early_bird_price != null && "Early bird",
                  !course.is_free && course.scholarship_open && "Scholarships",
                  !course.is_free && instalmentCourses.has(course.id) && "Instalments",
                ].filter(Boolean);
                return (
                  <TableRow key={course.id}>
                    <TableCell className="min-w-72">
                      <div className="flex items-center gap-3.5">
                        <CourseThumb src={course.thumbnail_url} title={course.title} className="h-11 w-16 shrink-0 rounded-md" />
                        <div className="min-w-0">
                          <Link to={`/course/${course.id}`} className="line-clamp-1 font-semibold text-forest hover:underline">{course.title}</Link>
                          <p className="line-clamp-1 text-meta">{course.profiles?.full_name || "No teacher"}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <button type="button" onClick={() => setPricingCourseId(course.id)} className="group rounded-md text-left" aria-label={`Edit pricing of ${course.title}`}>
                        <span className="tabular block font-medium text-forest group-hover:underline">{course.is_free ? "Free" : formatPrice(course.price || 0, course.currency || "RWF")}</span>
                        {offers.length > 0 && <span className="block text-meta">{offers.join(", ")}</span>}
                      </button>
                    </TableCell>
                    <TableCell>
                      <StatusPill tone={course.approval_status === "approved" ? "green" : course.approval_status === "pending" ? "amber" : "red"} className="capitalize">{course.approval_status}</StatusPill>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-9 w-9"
                        aria-pressed={course.is_featured}
                        aria-label={course.is_featured ? `Remove ${course.title} from featured` : `Feature ${course.title}`}
                        onClick={() => toggleFeatured(course.id, course.is_featured)}
                        disabled={processing}
                      >
                        <Star className={course.is_featured ? "fill-lime text-forest" : "text-muted-foreground"} />
                      </Button>
                    </TableCell>
                    <TableCell className="tabular whitespace-nowrap text-muted-foreground">{format(new Date(course.created_at), "d MMM yyyy")}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        {course.approval_status === "pending" && (
                          <Button size="sm" onClick={() => approveCourse(course.id)} disabled={processing}><Check />Approve</Button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost" className="h-9 w-9" aria-label={`Actions for ${course.title}`}><MoreHorizontal /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem onSelect={() => navigate(`/course/${course.id}`)}><Eye />View course</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => navigate(`/create-course?edit=${course.id}`)}><Pencil />Edit content</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setPricingCourseId(course.id)}><Tag />Pricing and offers</DropdownMenuItem>
                            {!course.is_free && <DropdownMenuItem onSelect={() => openChapterPreviewDialog(course)}><Lock />Chapter access</DropdownMenuItem>}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive focus:bg-destructive-surface focus:text-destructive-ink" disabled={processing} onSelect={() => handleDeleteClick(course)}><Trash2 />Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Dialog open={!!pricingCourse} onOpenChange={(open) => !open && setPricingCourseId(null)}>
        <DialogContent className="sm:max-w-xl">
          {pricingCourse && (
            <>
              <DialogHeader>
                <DialogTitle>Pricing and offers</DialogTitle>
                <DialogDescription>{pricingCourse.title}. Each change is saved as you make it.</DialogDescription>
              </DialogHeader>
              <div className="divide-y rounded-lg border">
                <OfferRow label="Paid course" description="Turn off to make the course free for everyone." checked={!pricingCourse.is_free} disabled={processing} onChange={(checked) => updatePricing(pricingCourse.id, { is_free: !checked })}>
                  {!pricingCourse.is_free && (
                    <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
                      <SavedInput type="number" label="Price" value={String(pricingCourse.price || 0)} onSave={(value) => updatePricing(pricingCourse.id, { price: Number(value) })} />
                      <Field label="Currency" htmlFor="pricing-currency">
                        <Select value={pricingCourse.currency || "RWF"} onValueChange={(value) => updatePricing(pricingCourse.id, { currency: value })}>
                          <SelectTrigger id="pricing-currency"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="RWF">RWF</SelectItem>
                            <SelectItem value="USD">USD</SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>
                  )}
                </OfferRow>
                {!pricingCourse.is_free && (
                  <>
                    <OfferRow label="Instalments" description="Two payments: half up front, half later." checked={instalmentCourses.has(pricingCourse.id)} disabled={processing} onChange={(checked) => toggleInstalmentPlan(pricingCourse.id, checked)} />
                    <OfferRow label="Scholarships" description="Let students apply for a reduced price." checked={!!pricingCourse.scholarship_open} disabled={processing} onChange={(checked) => updatePricing(pricingCourse.id, { scholarship_open: checked })}>
                      {pricingCourse.scholarship_open && (
                        <SavedInput type="number" label="Places" placeholder="No limit" className="sm:w-1/2" value={String(pricingCourse.scholarship_slots_max ?? "")} onSave={(value) => updatePricing(pricingCourse.id, { scholarship_slots_max: value ? Number(value) : null })} />
                      )}
                    </OfferRow>
                    <div className="space-y-4 px-5 py-4">
                      <div>
                        <p className="text-sm font-semibold text-forest">Early bird</p>
                        <p className="mt-0.5 text-sm leading-6 text-muted-foreground">A lower price between two dates. Leave the price empty for no offer.</p>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <SavedInput type="number" label="Price" value={String(pricingCourse.early_bird_price ?? "")} onSave={(value) => updatePricing(pricingCourse.id, { early_bird_price: value ? Number(value) : null })} />
                        <SavedInput type="number" label="Places" placeholder="No limit" value={String(pricingCourse.early_bird_max_seats ?? "")} onSave={(value) => updatePricing(pricingCourse.id, { early_bird_max_seats: value ? Number(value) : null })} />
                        <SavedInput type="datetime-local" label="Starts" value={pricingCourse.early_bird_start?.slice(0, 16) ?? ""} onSave={(value) => updatePricing(pricingCourse.id, { early_bird_start: value ? new Date(value).toISOString() : null })} />
                        <SavedInput type="datetime-local" label="Ends" value={pricingCourse.early_bird_end?.slice(0, 16) ?? ""} onSave={(value) => updatePricing(pricingCourse.id, { early_bird_end: value ? new Date(value).toISOString() : null })} />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{courseToDelete?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>All its content, enrolments and related data are deleted for good. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={processing} className={buttonVariants({ variant: "destructive" })}>{processing ? "Deleting..." : "Delete course"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={showChapterDialog} onOpenChange={setShowChapterDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Chapter access</DialogTitle>
            <DialogDescription>{selectedCourseForChapters?.title}. Anyone can open a free preview; the other chapters need a purchase.</DialogDescription>
          </DialogHeader>
          {chaptersLoading ? (
            <div className="space-y-2" aria-busy="true"><SkeletonBlock className="h-14" /><SkeletonBlock className="h-14" /><SkeletonBlock className="h-14" /></div>
          ) : chaptersList.length === 0 ? (
            <EmptyState bare icon={BookOpen} title="This course has no chapters yet" className="py-8" />
          ) : (
            <ul className="divide-y rounded-lg border">
              {chaptersList.map((chapter, index) => (
                <li key={chapter.id}>
                  <label className="flex cursor-pointer items-center gap-4 px-4 py-3">
                    <span className="tabular w-5 shrink-0 text-sm font-semibold text-eucalyptus">{index + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-forest">{chapter.title}</span>
                      <span className="block text-meta">{chapter.lesson_count} {chapter.lesson_count === 1 ? "lesson" : "lessons"}, {chapter.is_preview ? "free preview" : "locked"}</span>
                    </span>
                    <Switch checked={chapter.is_preview} onCheckedChange={() => toggleChapterPreview(chapter.id, chapter.is_preview)} aria-label={`Free preview of ${chapter.title}`} />
                  </label>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

/** A switch for one offer, with its own settings below when it is on. */
function OfferRow({ label, description, checked, disabled, onChange, children }: {
  label: string; description: string; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void; children?: ReactNode;
}) {
  return (
    <div className="px-5 py-4">
      <label className="flex cursor-pointer items-center justify-between gap-6">
        <span>
          <span className="block text-sm font-semibold text-forest">{label}</span>
          <span className="mt-0.5 block text-sm leading-6 text-muted-foreground">{description}</span>
        </span>
        <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />
      </label>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

/** Input that saves when the field is left, only if the value changed. */
function SavedInput({ label, value, onSave, className, ...props }: { label: string; value: string; onSave: (value: string) => void; type: string; placeholder?: string; className?: string }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} className={className}>
      <Input key={value} id={id} defaultValue={value} onBlur={(event) => event.target.value !== value && onSave(event.target.value)} {...props} />
    </Field>
  );
}

export default AdminCourses;
