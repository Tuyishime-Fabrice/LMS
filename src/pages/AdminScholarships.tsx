import { z } from "zod";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { format } from "date-fns";
import { AppShell } from "@/components/shell/AppShell";
import { GraduationCap } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, PageHeader, PageSkeleton, Person, SkeletonBlock, StatusPill } from "@/components/shell/page";

interface Application {
    id: string;
    course_id: string;
    student_id: string;
    full_name: string;
    email: string;
    phone: string | null;
    motivation: string;
    status: string;
    scholarship_level: string | null;
    generated_code: string | null;
    created_at: string;
    course_title?: string;
}

export default function AdminScholarships() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [accessChecked, setAccessChecked] = useState(false);
    const [applications, setApplications] = useState<Application[]>([]);
    const [filter, setFilter] = useState("pending");
    const [processingId, setProcessingId] = useState<string | null>(null);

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
        await fetchApplications();
    };

    const fetchApplications = async () => {
        setLoading(true);
        try {
            let query = supabase
                .from("scholarship_applications")
                .select("*")
                .order("created_at", { ascending: false });

            if (filter !== "all") {
                query = query.eq("status", z.enum(["pending", "approved", "rejected", "redeemed"]).parse(filter));
            }

            const { data, error } = await query;
            if (error) throw error;

            const enriched: Application[] = [];
            for (const app of data || []) {
                const { data: course } = await supabase
                    .from("courses")
                    .select("title")
                    .eq("id", app.course_id)
                    .maybeSingle();
                enriched.push({ ...app, course_title: course?.title });
            }
            setApplications(enriched);
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (accessChecked) fetchApplications();
    }, [filter, accessChecked]);

    const approve = async (app: Application, level: "full" | "partial" | "reduced") => {
        setProcessingId(app.id);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data, error } = await supabase.rpc("approve_scholarship_application", {
                p_application_id: app.id,
                p_admin_id: user.id,
                p_scholarship_level: level,
                p_discount_percent: level === "full" ? 100 : level === "partial" ? 50 : null,
                p_discount_fixed: level === "reduced" ? 20000 : null,
            });

            if (error) throw error;
            if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid approval response");
            if (!data.success) throw new Error(String(data.error || "Approval failed"));

            toast.success(`Approved — code: ${data.code}`);
            fetchApplications();
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setProcessingId(null);
        }
    };

    const reject = async (app: Application) => {
        setProcessingId(app.id);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data, error } = await supabase.rpc("reject_scholarship_application", {
                p_application_id: app.id,
                p_admin_id: user.id,
            });

            if (error) throw error;
            if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid rejection response");
            if (!data.success) throw new Error(String(data.error || "Rejection failed"));

            toast.success("Application rejected");
            fetchApplications();
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setProcessingId(null);
        }
    };

    if (!accessChecked) return <AppShell role="admin"><PageSkeleton stats={false} /></AppShell>;

    return (
        <AppShell role="admin">
            <PageHeader title="Scholarships" description="Read each application and issue a scholarship code." />

            <Tabs value={filter} onValueChange={setFilter}>
                <TabsList variant="line" className="mb-6">
                    <TabsTrigger value="pending">Pending</TabsTrigger>
                    <TabsTrigger value="approved">Approved</TabsTrigger>
                    <TabsTrigger value="redeemed">Redeemed</TabsTrigger>
                    <TabsTrigger value="rejected">Rejected</TabsTrigger>
                    <TabsTrigger value="all">All</TabsTrigger>
                </TabsList>
                <TabsContent value={filter}>
                    {loading && applications.length === 0 ? (
                        <div className="space-y-3" aria-busy="true"><SkeletonBlock className="h-36" /><SkeletonBlock className="h-36" /></div>
                    ) : applications.length === 0 ? (
                        <EmptyState icon={GraduationCap} title="No applications here" description="Students can apply on courses that have scholarships open." />
                    ) : (
                        <ul className="surface divide-y" aria-busy={loading}>
                            {applications.map((app) => (
                                <li key={app.id} className="grid gap-x-10 gap-y-5 px-5 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto]">
                                    <div className="min-w-0">
                                        <Person name={app.full_name} detail={[app.email, app.phone].filter(Boolean).join(" · ")} size="md" />
                                        <p className="mt-4 text-sm font-semibold text-forest">{app.course_title}</p>
                                        <p className="mt-1 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-slate-green">{app.motivation}</p>
                                        <p className="mt-2 text-meta">Applied {format(new Date(app.created_at), "d MMMM yyyy")}</p>
                                    </div>
                                    {app.status === "pending" ? (
                                        <div className="flex flex-wrap items-start gap-2">
                                            <Button size="sm" disabled={processingId === app.id} onClick={() => approve(app, "full")}>Award 100%</Button>
                                            <Button size="sm" variant="outline" disabled={processingId === app.id} onClick={() => approve(app, "partial")}>Award 50%</Button>
                                            <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive-surface hover:text-destructive-ink" disabled={processingId === app.id} onClick={() => reject(app)}>Reject</Button>
                                        </div>
                                    ) : (
                                        <div className="flex items-start gap-3 lg:flex-col lg:items-end">
                                            <StatusPill tone={app.status === "rejected" ? "red" : app.status === "redeemed" ? "blue" : "green"} className="capitalize">{app.status}</StatusPill>
                                            {app.generated_code && <p className="text-sm font-semibold tracking-wide text-forest">{app.generated_code}</p>}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </TabsContent>
            </Tabs>
        </AppShell>
    );
}
