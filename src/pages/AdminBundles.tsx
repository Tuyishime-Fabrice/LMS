import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { formatPrice } from "@/services/paymentService";
import { useToast } from "@/hooks/use-toast";
import { AppShell } from "@/components/shell/AppShell";
import { ConfirmDialog } from "@/components/shell/ConfirmDialog";
import { Package } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogFooter } from "@/components/ui/dialog";
import { EmptyState, Field, PageHeader, PageSkeleton, Panel } from "@/components/shell/page";

interface Course {
    id: string;
    title: string;
    price: number;
    is_free: boolean;
    currency: string;
}

interface Bundle {
    id: string;
    title: string;
    description: string | null;
    original_price: number;
    bundle_price: number;
    currency: string;
    is_active: boolean;
    created_at: string;
    courses: Course[];
}

export default function AdminBundles() {
    const { toast } = useToast();
    const [bundles, setBundles] = useState<Bundle[]>([]);
    const [allCourses, setAllCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingBundle, setEditingBundle] = useState<Bundle | null>(null);

    // Form state
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [bundlePrice, setBundlePrice] = useState("");
    const [currency, setCurrency] = useState("RWF");
    const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            // Fetch all paid courses
            const { data: courses } = await supabase
                .from("courses")
                .select("id, title, price, is_free, currency")
                .order("title");
            setAllCourses((courses as Course[]) || []);

            // Fetch all bundles
            const { data: bundlesData } = await supabase
                .from("course_bundles")
                .select("*")
                .order("created_at", { ascending: false });

            const enrichedBundles: Bundle[] = [];
            for (const bundle of bundlesData || []) {
                const { data: bundleCourses } = await supabase
                    .from("bundle_courses")
                    .select("course_id, courses:course_id(id, title, price, is_free, currency)")
                    .eq("bundle_id", bundle.id);

                enrichedBundles.push({
                    ...bundle,
                    courses: (bundleCourses || []).map((bc: any) => bc.courses).filter(Boolean),
                });
            }
            setBundles(enrichedBundles);
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
    };

    const openCreateDialog = () => {
        setEditingBundle(null);
        setTitle("");
        setDescription("");
        setBundlePrice("");
        setCurrency("RWF");
        setSelectedCourseIds([]);
        setDialogOpen(true);
    };

    const openEditDialog = (bundle: Bundle) => {
        setEditingBundle(bundle);
        setTitle(bundle.title);
        setDescription(bundle.description || "");
        setBundlePrice(String(bundle.bundle_price));
        setCurrency(bundle.currency);
        setSelectedCourseIds(bundle.courses.map((c) => c.id));
        setDialogOpen(true);
    };

    const calculateOriginalPrice = () => {
        return selectedCourseIds.reduce((sum, id) => {
            const course = allCourses.find((c) => c.id === id);
            return sum + (course?.price || 0);
        }, 0);
    };

    const handleSaveBundle = async () => {
        if (!title || selectedCourseIds.length < 2 || !bundlePrice) {
            toast({ title: "Error", description: "Title, at least 2 courses, and price are required", variant: "destructive" });
            return;
        }

        const originalPrice = calculateOriginalPrice();

        try {
            if (editingBundle) {
                // Update bundle
                const { error: updateError } = await supabase
                    .from("course_bundles")
                    .update({
                        title,
                        description: description || null,
                        original_price: originalPrice,
                        bundle_price: Number(bundlePrice),
                        currency,
                    })
                    .eq("id", editingBundle.id);

                if (updateError) throw updateError;

                // Delete old course associations
                await supabase.from("bundle_courses").delete().eq("bundle_id", editingBundle.id);

                // Insert new associations
                const { error: insertError } = await supabase
                    .from("bundle_courses")
                    .insert(selectedCourseIds.map((courseId) => ({
                        bundle_id: editingBundle.id,
                        course_id: courseId,
                    })));

                if (insertError) throw insertError;

                toast({ title: "Success", description: "Bundle updated!" });
            } else {
                // Create bundle
                const { data: newBundle, error: createError } = await supabase
                    .from("course_bundles")
                    .insert({
                        title,
                        description: description || null,
                        original_price: originalPrice,
                        bundle_price: Number(bundlePrice),
                        currency,
                    })
                    .select()
                    .single();

                if (createError) throw createError;

                // Insert course associations
                const { error: insertError } = await supabase
                    .from("bundle_courses")
                    .insert(selectedCourseIds.map((courseId) => ({
                        bundle_id: newBundle.id,
                        course_id: courseId,
                    })));

                if (insertError) throw insertError;

                toast({ title: "Success", description: "Bundle created!" });
            }

            setDialogOpen(false);
            fetchData();
        } catch (error: any) {
            console.error("Error saving bundle:", error);
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const toggleBundleActive = async (bundle: Bundle) => {
        try {
            const { error } = await supabase
                .from("course_bundles")
                .update({ is_active: !bundle.is_active })
                .eq("id", bundle.id);

            if (error) throw error;
            fetchData();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const deleteBundle = async (bundleId: string) => {
        try {
            const { error } = await supabase.from("course_bundles").delete().eq("id", bundleId);
            if (error) throw error;
            toast({ title: "Success", description: "Bundle deleted" });
            fetchData();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const toggleCourseSelection = (courseId: string) => {
        setSelectedCourseIds((prev) =>
            prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
        );
    };

    if (loading && bundles.length === 0) return <AppShell role="admin"><PageSkeleton stats={false} /></AppShell>;

    const createButton = <Button onClick={openCreateDialog}><Plus />Create bundle</Button>;
    const originalPrice = calculateOriginalPrice();
    const newPrice = Number(bundlePrice);

    return (
        <AppShell role="admin">
            <PageHeader title="Bundles" description="Groups of courses sold together for less." actions={createButton} />

            {bundles.length === 0 ? (
                <EmptyState icon={Package} title="No bundles yet" description="Put two or more courses together at a lower price." action={createButton} />
            ) : (
                <Panel flush>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Bundle</TableHead>
                                <TableHead>Courses</TableHead>
                                <TableHead className="text-right">Price</TableHead>
                                <TableHead>Active</TableHead>
                                <TableHead><span className="sr-only">Actions</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {bundles.map((bundle) => (
                                <TableRow key={bundle.id} className="align-top">
                                    <TableCell className="min-w-56">
                                        <p className="font-semibold text-forest">{bundle.title}</p>
                                        {bundle.description && <p className="mt-0.5 line-clamp-2 max-w-sm text-meta">{bundle.description}</p>}
                                    </TableCell>
                                    <TableCell className="min-w-60">
                                        <ul className="space-y-0.5">{bundle.courses.map((course) => <li key={course.id}>{course.title}</li>)}</ul>
                                    </TableCell>
                                    <TableCell className="tabular whitespace-nowrap text-right">
                                        <p className="font-semibold text-forest">{formatPrice(bundle.bundle_price, bundle.currency)}</p>
                                        <p className="text-meta"><s>{formatPrice(bundle.original_price, bundle.currency)}</s>, {savings(bundle.original_price, bundle.bundle_price)}% off</p>
                                    </TableCell>
                                    <TableCell><Switch checked={bundle.is_active} onCheckedChange={() => toggleBundleActive(bundle)} aria-label={`${bundle.title} active`} /></TableCell>
                                    <TableCell>
                                        <div className="flex justify-end gap-1">
                                            <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => openEditDialog(bundle)} aria-label={`Edit ${bundle.title}`}><Pencil /></Button>
                                            <ConfirmDialog title={`Delete "${bundle.title}"?`} description="The bundle is no longer sold. Its courses stay as they are." confirmLabel="Delete bundle" onConfirm={() => deleteBundle(bundle.id)}>
                                                <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-destructive" aria-label={`Delete ${bundle.title}`}><Trash2 /></Button>
                                            </ConfirmDialog>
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
                        <DialogTitle>{editingBundle ? "Edit bundle" : "Create bundle"}</DialogTitle>
                        <DialogDescription>Choose at least two courses and set one price for all of them.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-5">
                        <Field label="Title" htmlFor="bundle-title" required>
                            <Input id="bundle-title" placeholder="e.g. Data science starter pack" value={title} onChange={(event) => setTitle(event.target.value)} />
                        </Field>
                        <Field label="Description" htmlFor="bundle-description">
                            <Textarea id="bundle-description" rows={2} placeholder="What the bundle covers and who it is for" value={description} onChange={(event) => setDescription(event.target.value)} />
                        </Field>
                        <fieldset>
                            <legend className="mb-2 flex w-full items-baseline justify-between text-sm font-semibold text-forest">
                                Courses<span className="tabular font-normal text-muted-foreground">{selectedCourseIds.length} selected</span>
                            </legend>
                            <div className="max-h-56 divide-y overflow-y-auto rounded-lg border">
                                {allCourses.map((course) => (
                                    <label key={course.id} className="flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-leaf/50 has-[[data-state=checked]]:bg-leaf/50">
                                        <Checkbox checked={selectedCourseIds.includes(course.id)} onCheckedChange={() => toggleCourseSelection(course.id)} />
                                        <span className="min-w-0 flex-1 truncate text-sm text-forest">{course.title}</span>
                                        <span className="tabular text-meta">{course.is_free ? "Free" : formatPrice(course.price, course.currency)}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
                            <Field label="Bundle price" htmlFor="bundle-price" required>
                                <Input id="bundle-price" type="number" placeholder="0" value={bundlePrice} onChange={(event) => setBundlePrice(event.target.value)} />
                            </Field>
                            <Field label="Currency" htmlFor="bundle-currency">
                                <Select value={currency} onValueChange={setCurrency}>
                                    <SelectTrigger id="bundle-currency"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="RWF">RWF</SelectItem>
                                        <SelectItem value="USD">USD</SelectItem>
                                    </SelectContent>
                                </Select>
                            </Field>
                        </div>
                        {selectedCourseIds.length >= 2 && bundlePrice && (
                            <p className="tabular rounded-lg bg-leaf px-4 py-3 text-sm leading-6 text-forest" aria-live="polite">
                                Bought separately: {formatPrice(originalPrice, currency)}. {originalPrice > newPrice && <strong className="font-semibold">Students save {savings(originalPrice, newPrice)}%.</strong>}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveBundle}>{editingBundle ? "Save changes" : "Create bundle"}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppShell>
    );
}

function savings(original: number, price: number) {
    return original > 0 ? Math.round(((original - price) / original) * 100) : 0;
}
