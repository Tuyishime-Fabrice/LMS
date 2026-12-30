import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
import { toast as sonnerToast } from "sonner";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import { ConfirmDialog } from "@/components/shell/ConfirmDialog";
import { Tag } from "lucide-react";
import { DialogFooter } from "@/components/ui/dialog";
import { EmptyState, Field, PageHeader, PageSkeleton, Panel, StatusPill } from "@/components/shell/page";

interface CourseOption {
    id: string;
    title: string;
}

interface BundleOption {
    id: string;
    title: string;
}

interface Coupon {
    id: string;
    code: string;
    description: string | null;
    coupon_type: "promo" | "scholarship" | "early_bird" | "staff" | "referral";
    discount_type: "percent" | "fixed";
    discount_value: number;
    currency: string;
    max_uses: number | null;
    uses_count: number;
    max_uses_per_user: number | null;
    valid_from: string | null;
    valid_until: string | null;
    is_active: boolean;
    applies_to: "all" | "course" | "bundle";
    course_id: string | null;
    bundle_id: string | null;
    min_purchase_amount: number | null;
    created_at: string;
}

export default function AdminCoupons() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const [coupons, setCoupons] = useState<Coupon[]>([]);
    const [courses, setCourses] = useState<CourseOption[]>([]);
    const [bundles, setBundles] = useState<BundleOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [accessChecked, setAccessChecked] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);

    const [code, setCode] = useState("");
    const [description, setDescription] = useState("");
    const [couponType, setCouponType] = useState<Coupon["coupon_type"]>("promo");
    const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
    const [discountValue, setDiscountValue] = useState("");
    const [currency, setCurrency] = useState("RWF");
    const [maxUses, setMaxUses] = useState("");
    const [maxUsesPerUser, setMaxUsesPerUser] = useState("1");
    const [validFrom, setValidFrom] = useState("");
    const [validUntil, setValidUntil] = useState("");
    const [appliesTo, setAppliesTo] = useState<"all" | "course" | "bundle">("all");
    const [courseId, setCourseId] = useState("");
    const [bundleId, setBundleId] = useState("");
    const [minPurchase, setMinPurchase] = useState("");
    const [isActive, setIsActive] = useState(true);

    useEffect(() => {
        checkAdminAccess();
    }, []);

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
                sonnerToast.error("Access denied. Admin privileges required.");
                navigate("/");
                return;
            }

            setAccessChecked(true);
            await fetchData();
        } catch (error) {
            console.error("Error checking admin access:", error);
            sonnerToast.error("Failed to verify admin access");
            navigate("/");
        }
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const [{ data: couponData }, { data: courseData }, { data: bundleData }] = await Promise.all([
                supabase.from("coupons").select("*").order("created_at", { ascending: false }),
                supabase.from("courses").select("id, title").order("title"),
                supabase.from("course_bundles").select("id, title").order("title"),
            ]);

            setCoupons((couponData as Coupon[]) || []);
            setCourses((courseData as CourseOption[]) || []);
            setBundles((bundleData as BundleOption[]) || []);
        } catch (error) {
            console.error("Error fetching coupons:", error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setCode("");
        setDescription("");
        setCouponType("promo");
        setDiscountType("percent");
        setDiscountValue("");
        setCurrency("RWF");
        setMaxUses("");
        setMaxUsesPerUser("1");
        setValidFrom("");
        setValidUntil("");
        setAppliesTo("all");
        setCourseId("");
        setBundleId("");
        setMinPurchase("");
        setIsActive(true);
    };

    const openCreateDialog = () => {
        setEditingCoupon(null);
        resetForm();
        setDialogOpen(true);
    };

    const openEditDialog = (coupon: Coupon) => {
        setEditingCoupon(coupon);
        setCode(coupon.code);
        setDescription(coupon.description || "");
        setCouponType(coupon.coupon_type || "promo");
        setDiscountType(coupon.discount_type);
        setDiscountValue(String(coupon.discount_value));
        setCurrency(coupon.currency || "RWF");
        setMaxUses(coupon.max_uses != null ? String(coupon.max_uses) : "");
        setMaxUsesPerUser(coupon.max_uses_per_user != null ? String(coupon.max_uses_per_user) : "1");
        setValidFrom(coupon.valid_from ? coupon.valid_from.slice(0, 16) : "");
        setValidUntil(coupon.valid_until ? coupon.valid_until.slice(0, 16) : "");
        setAppliesTo(coupon.applies_to);
        setCourseId(coupon.course_id || "");
        setBundleId(coupon.bundle_id || "");
        setMinPurchase(coupon.min_purchase_amount != null ? String(coupon.min_purchase_amount) : "");
        setIsActive(coupon.is_active);
        setDialogOpen(true);
    };

    const handleSave = async () => {
        const trimmedCode = code.trim().toUpperCase();
        if (!trimmedCode) {
            toast({ title: "Error", description: "Coupon code is required", variant: "destructive" });
            return;
        }

        const value = Number(discountValue);
        if (!Number.isFinite(value) || value <= 0) {
            toast({ title: "Error", description: "Enter a valid discount value", variant: "destructive" });
            return;
        }

        if (discountType === "percent" && value > 100) {
            toast({ title: "Error", description: "Percent discount cannot exceed 100", variant: "destructive" });
            return;
        }

        if (appliesTo === "course" && !courseId) {
            toast({ title: "Error", description: "Select a course for this coupon", variant: "destructive" });
            return;
        }

        if (appliesTo === "bundle" && !bundleId) {
            toast({ title: "Error", description: "Select a bundle for this coupon", variant: "destructive" });
            return;
        }

        const payload = {
            code: trimmedCode,
            description: description.trim() || null,
            coupon_type: couponType,
            discount_type: discountType,
            discount_value: value,
            currency: discountType === "fixed" ? currency : "RWF",
            max_uses: maxUses.trim() ? Number(maxUses) : null,
            max_uses_per_user: maxUsesPerUser.trim() ? Number(maxUsesPerUser) : 1,
            valid_from: validFrom ? new Date(validFrom).toISOString() : null,
            valid_until: validUntil ? new Date(validUntil).toISOString() : null,
            is_active: isActive,
            applies_to: appliesTo,
            course_id: appliesTo === "course" ? courseId : null,
            bundle_id: appliesTo === "bundle" ? bundleId : null,
            min_purchase_amount: minPurchase.trim() ? Number(minPurchase) : null,
        };

        try {
            if (editingCoupon) {
                const { error } = await supabase.from("coupons").update(payload).eq("id", editingCoupon.id);
                if (error) throw error;
                toast({ title: "Success", description: "Coupon updated" });
            } else {
                const { error } = await supabase.from("coupons").insert(payload);
                if (error) throw error;
                toast({ title: "Success", description: "Coupon created" });
            }

            setDialogOpen(false);
            fetchData();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const toggleActive = async (coupon: Coupon) => {
        try {
            const { error } = await supabase
                .from("coupons")
                .update({ is_active: !coupon.is_active })
                .eq("id", coupon.id);
            if (error) throw error;
            fetchData();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const deleteCoupon = async (couponId: string) => {
        try {
            const { error } = await supabase.from("coupons").delete().eq("id", couponId);
            if (error) throw error;
            toast({ title: "Success", description: "Coupon deleted" });
            fetchData();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const scopeLabel = (coupon: Coupon) => {
        if (coupon.applies_to === "course") {
            const course = courses.find((c) => c.id === coupon.course_id);
            return course?.title || "Specific course";
        }
        if (coupon.applies_to === "bundle") {
            const bundle = bundles.find((b) => b.id === coupon.bundle_id);
            return bundle ? `${bundle.title} (bundle)` : "Specific bundle";
        }
        return "All purchases";
    };

    const discountLabel = (coupon: Coupon) => {
        if (coupon.discount_type === "percent") {
            return `${coupon.discount_value}% off`;
        }
        return `${formatPrice(coupon.discount_value, coupon.currency)} off`;
    };

    if (!accessChecked || (loading && coupons.length === 0)) return <AppShell role="admin"><PageSkeleton stats={false} /></AppShell>;

    const createButton = <Button onClick={openCreateDialog}><Plus />Create coupon</Button>;

    return (
        <AppShell role="admin">
            <PageHeader title="Coupons" description="Discount codes students enter at checkout." actions={createButton} />

            {coupons.length === 0 ? (
                <EmptyState icon={Tag} title="No coupons yet" description="Create a code for a promotion, a partner or your staff." action={createButton} />
            ) : (
                <Panel flush>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Code</TableHead>
                                <TableHead>Discount</TableHead>
                                <TableHead>Applies to</TableHead>
                                <TableHead className="text-right">Uses</TableHead>
                                <TableHead>Valid until</TableHead>
                                <TableHead>Active</TableHead>
                                <TableHead><span className="sr-only">Actions</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {coupons.map((coupon) => {
                                const expired = !!coupon.valid_until && new Date(coupon.valid_until) < new Date();
                                return (
                                    <TableRow key={coupon.id}>
                                        <TableCell className="min-w-44">
                                            <p className="font-semibold tracking-wide text-forest">{coupon.code}</p>
                                            {coupon.description && <p className="line-clamp-1 text-meta">{coupon.description}</p>}
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap">
                                            <p className="tabular font-medium text-forest">{discountLabel(coupon)}</p>
                                            <p className="text-meta">{couponTypes[coupon.coupon_type || "promo"]}</p>
                                        </TableCell>
                                        <TableCell className="min-w-44">{scopeLabel(coupon)}</TableCell>
                                        <TableCell className="tabular text-right">{coupon.uses_count}{coupon.max_uses != null && ` / ${coupon.max_uses}`}</TableCell>
                                        <TableCell className="tabular whitespace-nowrap text-muted-foreground">
                                            {!coupon.valid_until ? "No end date" : expired ? <StatusPill tone="amber">Expired</StatusPill> : format(new Date(coupon.valid_until), "d MMM yyyy")}
                                        </TableCell>
                                        <TableCell><Switch checked={coupon.is_active} onCheckedChange={() => toggleActive(coupon)} aria-label={`${coupon.code} active`} /></TableCell>
                                        <TableCell>
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => openEditDialog(coupon)} aria-label={`Edit ${coupon.code}`}><Pencil /></Button>
                                                <ConfirmDialog title={`Delete ${coupon.code}?`} description="Nobody can use the code any more. Past redemptions stay in the history." confirmLabel="Delete coupon" onConfirm={() => deleteCoupon(coupon.id)}>
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" aria-label={`Delete ${coupon.code}`}><Trash2 /></Button>
                                                </ConfirmDialog>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </Panel>
            )}

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>{editingCoupon ? "Edit coupon" : "Create coupon"}</DialogTitle>
                        <DialogDescription>Students enter this code at checkout.</DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Code" htmlFor="coupon-code" required>
                            <Input id="coupon-code" className="font-semibold uppercase tracking-wide" placeholder="SUMMER20" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} />
                        </Field>
                        <Field label="Type" htmlFor="coupon-type">
                            <Select value={couponType} onValueChange={(value) => setCouponType(value as Coupon["coupon_type"])}>
                                <SelectTrigger id="coupon-type"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {Object.entries(couponTypes).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </Field>
                        <Field label="Description" htmlFor="coupon-description" className="sm:col-span-2">
                            <Textarea id="coupon-description" rows={2} placeholder="Summer promotion" value={description} onChange={(event) => setDescription(event.target.value)} />
                        </Field>

                        <FormRule>Discount</FormRule>
                        <Field label="Discount as" htmlFor="discount-type">
                            <Select value={discountType} onValueChange={(value) => setDiscountType(value as "percent" | "fixed")}>
                                <SelectTrigger id="discount-type"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="percent">Percentage</SelectItem>
                                    <SelectItem value="fixed">Fixed amount</SelectItem>
                                </SelectContent>
                            </Select>
                        </Field>
                        <Field label={discountType === "percent" ? "Percentage" : "Amount"} htmlFor="discount-value" required>
                            <Input id="discount-value" type="number" min="0" step={discountType === "percent" ? "1" : "0.01"} placeholder={discountType === "percent" ? "20" : "5000"} value={discountValue} onChange={(event) => setDiscountValue(event.target.value)} />
                        </Field>
                        {discountType === "fixed" && (
                            <Field label="Currency" htmlFor="coupon-currency">
                                <Select value={currency} onValueChange={setCurrency}>
                                    <SelectTrigger id="coupon-currency"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="RWF">RWF</SelectItem>
                                        <SelectItem value="USD">USD</SelectItem>
                                    </SelectContent>
                                </Select>
                            </Field>
                        )}
                        <Field label="Minimum purchase" htmlFor="min-purchase">
                            <Input id="min-purchase" type="number" min="0" placeholder="No minimum" value={minPurchase} onChange={(event) => setMinPurchase(event.target.value)} />
                        </Field>

                        <FormRule>Where and when</FormRule>
                        <Field label="Applies to" htmlFor="applies-to">
                            <Select value={appliesTo} onValueChange={(value) => setAppliesTo(value as "all" | "course" | "bundle")}>
                                <SelectTrigger id="applies-to"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All purchases</SelectItem>
                                    <SelectItem value="course">One course</SelectItem>
                                    <SelectItem value="bundle">One bundle</SelectItem>
                                </SelectContent>
                            </Select>
                        </Field>
                        {appliesTo === "course" && (
                            <Field label="Course" htmlFor="coupon-course" required>
                                <Select value={courseId} onValueChange={setCourseId}>
                                    <SelectTrigger id="coupon-course"><SelectValue placeholder="Choose a course" /></SelectTrigger>
                                    <SelectContent>{courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}</SelectContent>
                                </Select>
                            </Field>
                        )}
                        {appliesTo === "bundle" && (
                            <Field label="Bundle" htmlFor="coupon-bundle" required>
                                <Select value={bundleId} onValueChange={setBundleId}>
                                    <SelectTrigger id="coupon-bundle"><SelectValue placeholder="Choose a bundle" /></SelectTrigger>
                                    <SelectContent>{bundles.map((bundle) => <SelectItem key={bundle.id} value={bundle.id}>{bundle.title}</SelectItem>)}</SelectContent>
                                </Select>
                            </Field>
                        )}
                        <Field label="Valid from" htmlFor="valid-from" className="sm:col-start-1">
                            <Input id="valid-from" type="datetime-local" value={validFrom} onChange={(event) => setValidFrom(event.target.value)} />
                        </Field>
                        <Field label="Valid until" htmlFor="valid-until">
                            <Input id="valid-until" type="datetime-local" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} />
                        </Field>
                        <Field label="Total uses" htmlFor="max-uses">
                            <Input id="max-uses" type="number" min="1" placeholder="No limit" value={maxUses} onChange={(event) => setMaxUses(event.target.value)} />
                        </Field>
                        <Field label="Uses per student" htmlFor="max-uses-user">
                            <Input id="max-uses-user" type="number" min="1" value={maxUsesPerUser} onChange={(event) => setMaxUsesPerUser(event.target.value)} />
                        </Field>
                        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border px-4 py-3 sm:col-span-2">
                            <span>
                                <span className="block text-sm font-semibold text-forest">Active</span>
                                <span className="block text-meta">Students can use the code now.</span>
                            </span>
                            <Switch checked={isActive} onCheckedChange={setIsActive} />
                        </label>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSave}>{editingCoupon ? "Save changes" : "Create coupon"}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppShell>
    );
}

const couponTypes: Record<Coupon["coupon_type"], string> = {
    promo: "Promotion",
    scholarship: "Scholarship",
    early_bird: "Early bird",
    staff: "Staff",
    referral: "Referral",
};

function FormRule({ children }: { children: string }) {
    return <h3 className="border-t pt-5 text-card-title sm:col-span-2">{children}</h3>;
}
