import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Plus, Trash2 } from "lucide-react";
import { formatPrice } from "@/services/paymentService";
import { toast } from "sonner";
import { AppShell } from "@/components/shell/AppShell";
import { ConfirmDialog } from "@/components/shell/ConfirmDialog";
import { Layers } from "lucide-react";
import { EmptyState, Field, PageHeader, PageSkeleton, Panel, Toolbar } from "@/components/shell/page";

const TIER_OPTIONS = [
    { code: "student", label: "Student / Individual" },
    { code: "ngo", label: "NGO / Non-profit" },
    { code: "corporate", label: "Corporate" },
    { code: "partner", label: "Partner" },
];

interface Course {
    id: string;
    title: string;
    price: number;
    currency: string;
}

interface TierRow {
    id: string;
    tier_code: string;
    price: number;
    currency: string;
    label: string | null;
    is_active: boolean;
}

export default function AdminPricing() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [accessChecked, setAccessChecked] = useState(false);
    const [courses, setCourses] = useState<Course[]>([]);
    const [selectedCourseId, setSelectedCourseId] = useState("");
    const [tiers, setTiers] = useState<TierRow[]>([]);
    const [newTier, setNewTier] = useState("student");
    const [newPrice, setNewPrice] = useState("");

    useEffect(() => {
        checkAdminAccess();
    }, []);

    const checkAdminAccess = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            navigate("/auth");
            return;
        }
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
        if (profile?.role !== "admin") {
            toast.error("Access denied");
            navigate("/");
            return;
        }
        setAccessChecked(true);

        const { data } = await supabase
            .from("courses")
            .select("id, title, price, currency")
            .eq("is_free", false)
            .order("title");
        setCourses((data as Course[]) || []);
        setSelectedCourseId(data?.[0]?.id || "");
        setLoading(false);
    };

    const fetchTiers = async (courseId: string) => {
        if (!courseId) {
            setTiers([]);
            return;
        }
        const { data, error } = await supabase
            .from("course_price_tiers")
            .select("*")
            .eq("course_id", courseId)
            .order("tier_code");
        if (error) {
            toast.error(error.message);
            return;
        }
        setTiers((data as TierRow[]) || []);
        const priced = new Set((data || []).map((tier) => tier.tier_code));
        setNewTier(TIER_OPTIONS.find((option) => !priced.has(option.code))?.code || "student");
    };

    useEffect(() => {
        if (selectedCourseId) fetchTiers(selectedCourseId);
    }, [selectedCourseId]);

    const addTier = async () => {
        if (!selectedCourseId || !newPrice.trim()) return;
        const course = courses.find((c) => c.id === selectedCourseId);
        const { error } = await supabase.from("course_price_tiers").insert({
            course_id: selectedCourseId,
            tier_code: newTier,
            price: Number(newPrice),
            currency: course?.currency || "RWF",
            label: TIER_OPTIONS.find((t) => t.code === newTier)?.label,
        });
        if (error) {
            toast.error(error.message);
            return;
        }
        toast.success("Tier price added");
        setNewPrice("");
        fetchTiers(selectedCourseId);
    };

    const deleteTier = async (id: string) => {
        const { error } = await supabase.from("course_price_tiers").delete().eq("id", id);
        if (error) toast.error(error.message);
        else fetchTiers(selectedCourseId);
    };

    if (!accessChecked || loading) return <AppShell role="admin"><PageSkeleton stats={false} /></AppShell>;

    const selectedCourse = courses.find((course) => course.id === selectedCourseId);
    const hasTier = (code: string) => tiers.some((tier) => tier.tier_code === code);

    return (
        <AppShell role="admin">
            <PageHeader title="Pricing tiers" description="Set a different price for each group of learners. Choose a learner's tier on the Users page." />

            {!selectedCourse ? (
                <EmptyState icon={Layers} title="No paid courses yet" description="Set a price on a course first. Its tiers can then be added here." />
            ) : (
                <>
                    <Toolbar>
                        <Field label="Course" htmlFor="pricing-course" className="w-full max-w-xl">
                            <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                                <SelectTrigger id="pricing-course"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {courses.map((course) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </Field>
                    </Toolbar>

                    <Panel flush>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Tier</TableHead>
                                    <TableHead className="text-right">Price</TableHead>
                                    <TableHead className="text-right">Against standard</TableHead>
                                    <TableHead className="w-16"><span className="sr-only">Actions</span></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell>
                                        <p className="font-medium text-forest">Standard</p>
                                        <p className="text-meta max-sm:hidden">Everyone without a tier price below</p>
                                    </TableCell>
                                    <TableCell className="tabular text-right font-semibold text-forest">{formatPrice(selectedCourse.price, selectedCourse.currency)}</TableCell>
                                    <TableCell className="text-right text-muted-foreground">–</TableCell>
                                    <TableCell />
                                </TableRow>
                                {tiers.map((tier) => (
                                    <TableRow key={tier.id}>
                                        <TableCell className="font-medium text-forest">{tier.label || tier.tier_code}</TableCell>
                                        <TableCell className="tabular text-right font-semibold text-forest">{formatPrice(tier.price, tier.currency)}</TableCell>
                                        <TableCell className="tabular text-right text-muted-foreground">{difference(tier, selectedCourse)}</TableCell>
                                        <TableCell className="text-right">
                                            <ConfirmDialog
                                                title="Remove this tier price?"
                                                description={`${tier.label || tier.tier_code} learners will pay the standard price for ${selectedCourse.title}.`}
                                                confirmLabel="Remove"
                                                onConfirm={() => deleteTier(tier.id)}
                                            >
                                                <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-destructive" aria-label={`Remove ${tier.label || tier.tier_code} price`}><Trash2 /></Button>
                                            </ConfirmDialog>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        <form className="flex flex-col gap-3 border-t bg-ivory/50 px-5 py-5 sm:flex-row sm:items-end" onSubmit={(event) => { event.preventDefault(); addTier(); }}>
                            <Field label="Tier" htmlFor="new-tier" className="sm:w-60">
                                <Select value={newTier} onValueChange={setNewTier}>
                                    <SelectTrigger id="new-tier"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {TIER_OPTIONS.map((option) => <SelectItem key={option.code} value={option.code} disabled={hasTier(option.code)}>{option.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </Field>
                            <Field label={`Price (${selectedCourse.currency})`} htmlFor="new-price" className="sm:w-44">
                                <Input id="new-price" type="number" value={newPrice} onChange={(event) => setNewPrice(event.target.value)} />
                            </Field>
                            <Button type="submit" disabled={!newPrice.trim() || hasTier(newTier)}><Plus />Add tier price</Button>
                        </form>
                    </Panel>
                </>
            )}
        </AppShell>
    );
}

function difference(tier: TierRow, course: Course) {
    if (!course.price || tier.currency !== course.currency) return "–";
    const percent = Math.round(((tier.price - course.price) / course.price) * 100);
    return percent === 0 ? "Same price" : `${Math.abs(percent)}% ${percent < 0 ? "less" : "more"}`;
}
