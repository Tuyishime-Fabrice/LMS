import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { beginPaymentSignUp, clearPaymentReturn } from "@/lib/coursePaymentReturn";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Package } from "lucide-react";
import { CatalogueLayout } from "@/components/site/CatalogueLayout";
import { EmptyState, SkeletonBlock, StatusPill } from "@/components/shell/page";
import { CourseThumb } from "@/features/learning/CourseThumb";
import { useAuth } from "@/hooks/useAuth";
import { formatPrice } from "@/services/paymentService";
import { PurchaseDialog } from "@/components/PurchaseDialog";

interface Bundle {
    id: string;
    title: string;
    description: string | null;
    thumbnail_url: string | null;
    original_price: number;
    bundle_price: number;
    currency: string;
    is_active: boolean;
    courses: {
        id: string;
        title: string;
        thumbnail_url: string | null;
    }[];
}

export default function BrowseBundles() {
    const navigate = useNavigate();
    const { user, loading: authLoading } = useAuth();
    const [searchParams] = useSearchParams();
    const [bundles, setBundles] = useState<Bundle[]>([]);
    const [loading, setLoading] = useState(true);
    const [purchaseBundle, setPurchaseBundle] = useState<Bundle | null>(null);

    useEffect(() => {
        fetchBundles();
    }, []);

    useEffect(() => {
        if (authLoading || !user || loading || searchParams.get("paymentStep") !== "payment") return;
        const bundle = bundles.find((item) => item.id === searchParams.get("bundle"));
        if (!bundle) return;
        setPurchaseBundle(bundle);
        clearPaymentReturn();
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("paymentStep");
        navigate({ pathname: window.location.pathname, search: nextParams.toString(), hash: window.location.hash }, { replace: true });
    }, [authLoading, user, loading, bundles, searchParams, navigate]);

    const fetchBundles = async () => {
        setLoading(true);
        try {
            const { data: bundlesData, error: bundlesError } = await supabase
                .from("course_bundles")
                .select("*")
                .eq("is_active", true)
                .order("created_at", { ascending: false });

            if (bundlesError) throw bundlesError;

            const bundleIds = (bundlesData || []).map((bundle) => bundle.id);
            let coursesByBundle = new Map<string, Bundle["courses"]>();

            if (bundleIds.length > 0) {
                const { data: bundleCourses, error: bundleCoursesError } = await supabase
                    .from("bundle_courses")
                    .select("bundle_id, courses:course_id(id, title, thumbnail_url)")
                    .in("bundle_id", bundleIds);

                if (bundleCoursesError) throw bundleCoursesError;

                coursesByBundle = (bundleCourses || []).reduce((map, bundleCourse: any) => {
                    const existingCourses = map.get(bundleCourse.bundle_id) || [];
                    if (bundleCourse.courses) {
                        existingCourses.push(bundleCourse.courses);
                    }
                    map.set(bundleCourse.bundle_id, existingCourses);
                    return map;
                }, new Map<string, Bundle["courses"]>());
            }

            const bundlesWithCourses: Bundle[] = (bundlesData || []).map((bundle) => ({
                ...bundle,
                courses: coursesByBundle.get(bundle.id) || [],
            }));

            setBundles(bundlesWithCourses);
        } catch (error) {
            console.error("Error fetching bundles:", error);
        } finally {
            setLoading(false);
        }
    };

    const getDiscount = (original: number, discounted: number) => {
        if (original <= 0) return 0;
        return Math.round(((original - discounted) / original) * 100);
    };

    const claim = (bundle: Bundle) => {
        if (!user) {
            navigate(beginPaymentSignUp(`/bundles?bundle=${bundle.id}`));
            return;
        }
        setPurchaseBundle(bundle);
    };

    return (
        <CatalogueLayout title="Course bundles" description="Take several courses together and pay less than buying them one by one.">
            <div className="grid gap-5 lg:grid-cols-2" aria-busy={loading}>
                {loading ? (
                    [1, 2].map((item) => <SkeletonBlock key={item} className="h-80 rounded-xl" />)
                ) : bundles.length === 0 ? (
                    <EmptyState
                        className="col-span-full"
                        icon={Package}
                        title="No bundles available"
                        description="Check back later, or start with a single course."
                        action={<Button variant="outline" onClick={() => navigate("/courses")}>Browse courses</Button>}
                    />
                ) : (
                    bundles.map((bundle) => {
                        const discount = getDiscount(bundle.original_price, bundle.bundle_price);
                        return (
                            <article key={bundle.id} className="surface flex flex-col overflow-hidden">
                                <div className="flex-1 p-6 sm:p-7">
                                    <div className="flex items-start justify-between gap-4">
                                        <h2 className="font-display text-xl font-semibold leading-snug tracking-[-0.02em] text-forest">{bundle.title}</h2>
                                        {discount > 0 && <StatusPill tone="lime" className="font-semibold">Save {discount}%</StatusPill>}
                                    </div>
                                    {bundle.description && <p className="mt-2 text-[0.9375rem] leading-6 text-muted-foreground">{bundle.description}</p>}
                                    <h3 className="mt-6 text-sm font-medium text-muted-foreground">
                                        {bundle.courses.length} {bundle.courses.length === 1 ? "course" : "courses"} included
                                    </h3>
                                    <ul className="mt-2 divide-y border-y">
                                        {bundle.courses.map((course) => (
                                            <li key={course.id} className="flex items-center gap-3.5 py-3">
                                                <CourseThumb src={course.thumbnail_url} title={course.title} className="h-11 w-16 shrink-0 rounded-md" />
                                                <span className="text-[0.9375rem] font-medium leading-5 text-forest">{course.title}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-ivory/60 px-6 py-5 sm:px-7">
                                    <p className="tabular flex items-baseline gap-2.5">
                                        <span className="font-display text-2xl font-semibold tracking-[-0.025em] text-forest">{formatPrice(bundle.bundle_price, bundle.currency)}</span>
                                        {bundle.original_price > bundle.bundle_price && (
                                            <s className="text-sm text-muted-foreground"><span className="sr-only">Usual price </span>{formatPrice(bundle.original_price, bundle.currency)}</s>
                                        )}
                                    </p>
                                    <Button onClick={() => claim(bundle)}>Get this bundle</Button>
                                </div>
                            </article>
                        );
                    })
                )}
            </div>

            {purchaseBundle && (
                <PurchaseDialog
                    open={!!purchaseBundle}
                    onOpenChange={(open) => !open && setPurchaseBundle(null)}
                    type="bundle"
                    item={{
                        id: purchaseBundle.id,
                        title: purchaseBundle.title,
                        price: purchaseBundle.bundle_price,
                        currency: purchaseBundle.currency,
                    }}
                    onSuccess={() => {
                        setPurchaseBundle(null);
                        fetchBundles();
                    }}
                />
            )}
        </CatalogueLayout>
    );
}
