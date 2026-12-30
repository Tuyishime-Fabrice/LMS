import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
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
import { CreditCard, Tag } from "lucide-react";
import { formatPrice } from "@/services/paymentService";
import { toast } from "sonner";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import { CalendarClock, RefreshCw } from "lucide-react";
import { BarList } from "@/components/admin/BarList";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    EmptyState, PageHeader, PageSkeleton, Panel, SearchField, SkeletonBlock, StatStrip, StatusPill, TabCount, Toolbar, type PillTone,
} from "@/components/shell/page";

interface Payment {
    id: string;
    student_id: string;
    course_id: string | null;
    bundle_id: string | null;
    amount: number;
    currency: string;
    payment_method: string | null;
    reference_id: string;
    transaction_id: string | null;
    status: string;
    payer_phone: string | null;
    payer_email: string | null;
    payment_provider?: string | null;
    payment_track?: string | null;
    created_at: string;
    student_name?: string;
    course_title?: string;
    bundle_title?: string;
}

interface InstalmentRow {
    enrollment_id: string;
    student_name: string;
    course_title: string;
    total_amount: number;
    currency: string;
    status: string;
    paid_count: number;
    pending_count: number;
    overdue_count: number;
    next_due_date: string | null;
}

interface CouponStat {
    coupon_id: string;
    code: string;
    coupon_type: string;
    discount_type: string;
    discount_value: number;
    max_uses: number | null;
    uses_count: number;
    redemption_count: number;
    total_discount: number;
    is_active: boolean;
}

export default function AdminPayments() {
    const navigate = useNavigate();
    const [payments, setPayments] = useState<Payment[]>([]);
    const [loading, setLoading] = useState(true);
    const [accessChecked, setAccessChecked] = useState(false);
    const [filter, setFilter] = useState<string>("all");
    const [search, setSearch] = useState("");
    const [period, setPeriod] = useState<string>("30d");
    const [instalments, setInstalments] = useState<InstalmentRow[]>([]);
    const [couponStats, setCouponStats] = useState<CouponStat[]>([]);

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
                toast.error("Access denied. Admin privileges required.");
                navigate("/");
                return;
            }

            setAccessChecked(true);
            await Promise.all([fetchPayments(), fetchInstalments(), fetchCouponStats()]);
        } catch (error) {
            console.error("Error checking admin access:", error);
            toast.error("Failed to verify admin access");
            navigate("/");
        }
    };

    const periodStart = useMemo(() => {
        const now = new Date();
        if (period === "7d") return new Date(now.getTime() - 7 * 86400000);
        if (period === "30d") return new Date(now.getTime() - 30 * 86400000);
        if (period === "90d") return new Date(now.getTime() - 90 * 86400000);
        return null;
    }, [period]);

    const { stats, trackStats, topCourses } = useMemo(() => {
        const inPeriod = periodStart
            ? payments.filter((p) => new Date(p.created_at) >= periodStart)
            : payments;
        const successPayments = inPeriod.filter((p) => p.status === "success");

        const tracks: Record<string, number> = {};
        for (const p of successPayments) {
            const key = p.payment_track || "full";
            tracks[key] = (tracks[key] || 0) + p.amount;
        }

        const courseRevenue: Record<string, number> = {};
        for (const p of successPayments) {
            if (p.course_title) {
                courseRevenue[p.course_title] = (courseRevenue[p.course_title] || 0) + p.amount;
            }
        }

        return {
            stats: {
                total: inPeriod.length,
                success: successPayments.length,
                pending: inPeriod.filter((p) => p.status === "pending").length,
                failed: inPeriod.filter((p) => p.status === "failed").length,
                revenue: successPayments.reduce((sum, p) => sum + p.amount, 0),
            },
            trackStats: tracks,
            topCourses: Object.entries(courseRevenue)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([title, revenue]) => ({ title, revenue })),
        };
    }, [payments, periodStart]);

    const fetchCouponStats = async () => {
        try {
            const { data, error } = await supabase.rpc("get_coupon_redemption_stats");
            if (error) throw error;
            setCouponStats((data as CouponStat[]) || []);
        } catch (error) {
            console.error("Error fetching coupon stats:", error);
        }
    };

    const fetchInstalments = async () => {
        try {
            const { data, error } = await supabase.rpc("get_instalment_tracker");
            if (error) throw error;
            setInstalments((data as InstalmentRow[]) || []);
        } catch (error) {
            console.error("Error fetching instalments:", error);
        }
    };

    const fetchPayments = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from("payments")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) throw error;

            // Enrich with student names, course titles
            const enriched: Payment[] = [];
            for (const payment of data || []) {
                let student_name = payment.payer_email || "Unknown";
                let course_title = null;
                let bundle_title = null;

                // Get student name
                const { data: profile } = await supabase
                    .from("profiles")
                    .select("full_name")
                    .eq("id", payment.student_id)
                    .single();
                if (profile) student_name = profile.full_name || student_name;

                // Get course/bundle title
                if (payment.course_id) {
                    const { data: course } = await supabase
                        .from("courses")
                        .select("title")
                        .eq("id", payment.course_id)
                        .single();
                    if (course) course_title = course.title;
                }
                if (payment.bundle_id) {
                    const { data: bundle } = await supabase
                        .from("course_bundles")
                        .select("title")
                        .eq("id", payment.bundle_id)
                        .single();
                    if (bundle) bundle_title = bundle.title;
                }

                enriched.push({ ...payment, student_name, course_title, bundle_title });
            }

            setPayments(enriched);
        } catch (error) {
            console.error("Error fetching payments:", error);
        } finally {
            setLoading(false);
        }
    };

    const filteredPayments = payments.filter((p) => {
        const matchesFilter = filter === "all" || p.status === filter;
        const matchesSearch =
            search === "" ||
            p.student_name?.toLowerCase().includes(search.toLowerCase()) ||
            p.course_title?.toLowerCase().includes(search.toLowerCase()) ||
            p.bundle_title?.toLowerCase().includes(search.toLowerCase()) ||
            p.reference_id.toLowerCase().includes(search.toLowerCase());
        return matchesFilter && matchesSearch;
    });

    if (!accessChecked) return <AppShell role="admin"><PageSkeleton /></AppShell>;

    const refresh = () => {
        fetchPayments();
        fetchInstalments();
        fetchCouponStats();
    };

    return (
        <AppShell role="admin">
            <PageHeader
                title="Payments"
                description="Every course and bundle purchase, instalment plan and coupon."
                actions={
                    <>
                        <Select value={period} onValueChange={setPeriod}>
                            <SelectTrigger className="w-40" aria-label="Period of the summary"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="7d">Last 7 days</SelectItem>
                                <SelectItem value="30d">Last 30 days</SelectItem>
                                <SelectItem value="90d">Last 90 days</SelectItem>
                                <SelectItem value="all">All time</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button variant="outline" onClick={refresh} disabled={loading}><RefreshCw className={loading ? "animate-spin" : undefined} />Refresh</Button>
                    </>
                }
            />

            <StatStrip loading={loading} stats={[
                { label: "Revenue", value: formatPrice(stats.revenue, "RWF") },
                { label: "Successful", value: stats.success, onClick: () => setFilter("success") },
                { label: "Pending", value: stats.pending, onClick: () => setFilter("pending") },
                { label: "Failed", value: stats.failed, onClick: () => setFilter("failed") },
            ]} />

            {!loading && topCourses.length + Object.keys(trackStats).length > 0 && (
                <div className="mb-8 grid gap-6 lg:grid-cols-2">
                    <Panel title="Revenue by course" description="The five that earned the most in this period.">
                        {topCourses.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No course revenue in this period.</p>
                        ) : (
                            <BarList items={topCourses.map((course) => ({ label: course.title, value: course.revenue, display: formatPrice(course.revenue, "RWF") }))} />
                        )}
                    </Panel>
                    <Panel title="Revenue by payment type" description="Full price, instalments and offers.">
                        <BarList items={Object.entries(trackStats).sort((a, b) => b[1] - a[1]).map(([track, amount]) => ({ label: words(track), value: amount, display: formatPrice(amount, "RWF") }))} />
                    </Panel>
                </div>
            )}

            <Tabs defaultValue="payments">
                <TabsList variant="line">
                    <TabsTrigger value="payments">All payments<TabCount>{payments.length}</TabCount></TabsTrigger>
                    <TabsTrigger value="instalments">Instalments<TabCount>{instalments.length}</TabCount></TabsTrigger>
                    <TabsTrigger value="coupons">Coupon use<TabCount>{couponStats.length}</TabCount></TabsTrigger>
                </TabsList>

                <TabsContent value="payments">
                    <Toolbar>
                        <SearchField placeholder="Search by student, course or reference" value={search} onChange={(event) => setSearch(event.target.value)} />
                        <Select value={filter} onValueChange={setFilter}>
                            <SelectTrigger className="w-full sm:w-44" aria-label="Status"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All statuses</SelectItem>
                                <SelectItem value="success">Successful</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="failed">Failed</SelectItem>
                            </SelectContent>
                        </Select>
                    </Toolbar>
                    <Panel flush>
                        {loading ? (
                            <div className="space-y-2 p-5" aria-busy="true">{[1, 2, 3, 4].map((row) => <SkeletonBlock key={row} className="h-12" />)}</div>
                        ) : filteredPayments.length === 0 ? (
                            <EmptyState bare icon={CreditCard} title="No payments found" description="Purchases appear here as soon as a student starts to pay." />
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Student</TableHead>
                                        <TableHead>Purchase</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Method</TableHead>
                                        <TableHead>Date</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredPayments.map((payment) => (
                                        <TableRow key={payment.id}>
                                            <TableCell>
                                                <p className="font-medium text-forest">{payment.student_name}</p>
                                                <p className="text-meta">{payment.payer_email}</p>
                                            </TableCell>
                                            <TableCell className="min-w-56">
                                                <p className="line-clamp-1 text-forest">{payment.course_title || payment.bundle_title || "–"}</p>
                                                <p className="text-meta">{[payment.bundle_id && "Bundle", words(payment.payment_track || "full")].filter(Boolean).join(" · ")}</p>
                                            </TableCell>
                                            <TableCell className="tabular whitespace-nowrap text-right font-semibold text-forest">{formatPrice(payment.amount, payment.currency)}</TableCell>
                                            <TableCell><PaymentStatus status={payment.status} /></TableCell>
                                            <TableCell>
                                                <p className="text-forest">{payment.payment_method === "MTN_MOMO_RWA" ? "MTN MoMo" : words(payment.payment_method || "–")}</p>
                                                <p className="text-meta capitalize">{payment.payment_provider}</p>
                                            </TableCell>
                                            <TableCell className="tabular whitespace-nowrap">
                                                <p className="text-slate-green">{format(new Date(payment.created_at), "d MMM yyyy, HH:mm")}</p>
                                                <p className="text-meta">{payment.reference_id}</p>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </Panel>
                </TabsContent>

                <TabsContent value="instalments">
                    <Panel flush>
                        {instalments.length === 0 ? (
                            <EmptyState bare icon={CalendarClock} title="No active instalment plans" description="Turn on instalments in the pricing of a course." />
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Student</TableHead>
                                        <TableHead>Course</TableHead>
                                        <TableHead className="text-right">Total</TableHead>
                                        <TableHead className="text-right">Paid</TableHead>
                                        <TableHead className="text-right">Pending</TableHead>
                                        <TableHead>Next due</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {instalments.map((row) => (
                                        <TableRow key={row.enrollment_id}>
                                            <TableCell className="font-medium text-forest">{row.student_name}</TableCell>
                                            <TableCell>{row.course_title}</TableCell>
                                            <TableCell className="tabular whitespace-nowrap text-right font-semibold text-forest">{formatPrice(Number(row.total_amount), row.currency)}</TableCell>
                                            <TableCell className="tabular text-right">{row.paid_count}</TableCell>
                                            <TableCell className="tabular text-right">{row.pending_count}</TableCell>
                                            <TableCell className="tabular whitespace-nowrap text-muted-foreground">{row.next_due_date ? format(new Date(row.next_due_date), "d MMM yyyy") : "–"}</TableCell>
                                            <TableCell>
                                                <StatusPill tone={row.overdue_count > 0 ? "red" : "neutral"}>{row.overdue_count > 0 ? `${row.overdue_count} overdue` : words(row.status)}</StatusPill>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </Panel>
                </TabsContent>

                <TabsContent value="coupons">
                    <Panel flush>
                        {couponStats.length === 0 ? (
                            <EmptyState bare icon={Tag} title="No coupon data yet" description="Redemptions and total discounts are counted here." />
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Code</TableHead>
                                        <TableHead>Type</TableHead>
                                        <TableHead className="text-right">Uses</TableHead>
                                        <TableHead className="text-right">Redemptions</TableHead>
                                        <TableHead className="text-right">Total discount</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {couponStats.slice(0, 15).map((row) => (
                                        <TableRow key={row.coupon_id}>
                                            <TableCell className="tabular font-semibold text-forest">{row.code}</TableCell>
                                            <TableCell>{words(row.coupon_type)}</TableCell>
                                            <TableCell className="tabular text-right">{row.uses_count}{row.max_uses != null && ` / ${row.max_uses}`}</TableCell>
                                            <TableCell className="tabular text-right">{row.redemption_count}</TableCell>
                                            <TableCell className="tabular whitespace-nowrap text-right font-semibold text-forest">{formatPrice(Number(row.total_discount), "RWF")}</TableCell>
                                            <TableCell><StatusPill tone={row.is_active ? "green" : "neutral"}>{row.is_active ? "Active" : "Inactive"}</StatusPill></TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </Panel>
                </TabsContent>
            </Tabs>
        </AppShell>
    );
}

const paymentStatuses: Record<string, { label: string; tone: PillTone }> = {
    success: { label: "Successful", tone: "green" },
    pending: { label: "Pending", tone: "amber" },
    failed: { label: "Failed", tone: "red" },
};

function PaymentStatus({ status }: { status: string }) {
    const known = paymentStatuses[status];
    return <StatusPill tone={known?.tone}>{known?.label || words(status)}</StatusPill>;
}

/** "early_bird" becomes "Early bird". */
function words(value: string) {
    const text = value.replace(/_/g, " ");
    return text.charAt(0).toUpperCase() + text.slice(1);
}
