import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/services/paymentService";
import { format } from "date-fns";
import { StatusPill } from "@/components/shell/page";
import { useDateLocale } from "@/features/learning/hooks";
import { PurchaseDialog } from "@/components/PurchaseDialog";
import { cn } from "@/lib/utils";

interface PendingInstalment {
    schedule_id: string;
    enrollment_id: string;
    course_id: string;
    course_title: string;
    instalment_number: number;
    amount: number;
    currency: string;
    due_date: string;
    status: string;
}

export function StudentInstalments({ className }: { className?: string }) {
    const { t } = useTranslation();
    const locale = useDateLocale();
    const [items, setItems] = useState<PendingInstalment[]>([]);
    const [loading, setLoading] = useState(true);
    const [payTarget, setPayTarget] = useState<PendingInstalment | null>(null);

    const fetchPending = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase.rpc("get_student_pending_instalments");
            if (error) throw error;
            setItems((data as PendingInstalment[]) || []);
        } catch (error) {
            console.error("Error loading instalments:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPending();
    }, []);

    if (loading) return null;
    if (items.length === 0) return null;
    const total = items.reduce((sum, item) => sum + Number(item.amount), 0);

    return (
        <>
            <section aria-labelledby="instalments-title" className={cn("surface overflow-hidden", className)}>
                <div className="flex items-baseline justify-between gap-4 border-b px-5 py-3.5">
                    <h2 id="instalments-title" className="text-card-title">{t("instalments.title", "Pending instalments")}</h2>
                    <p className="tabular text-sm text-muted-foreground">{t("instalments.toPay", "{{amount}} to pay", { amount: formatPrice(total, items[0].currency) })}</p>
                </div>
                <ul className="divide-y">
                    {items.map((item) => {
                        const overdue = item.status === "overdue";
                        return (
                            <li key={item.schedule_id} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 px-5 py-3.5 sm:grid-cols-[1fr_auto_auto]">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-forest">{item.course_title}</p>
                                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-meta">
                                        {t("instalments.number", "Instalment {{number}}", { number: item.instalment_number })}
                                        <StatusPill tone={overdue ? "red" : "amber"}>
                                            {overdue
                                                ? t("instalments.overdue", "Overdue since {{date}}", { date: format(new Date(item.due_date), "d MMM yyyy", { locale }) })
                                                : t("instalments.due", "Due {{date}}", { date: format(new Date(item.due_date), "d MMM yyyy", { locale }) })}
                                        </StatusPill>
                                    </p>
                                </div>
                                <p className="tabular text-sm font-semibold text-forest max-sm:col-start-1">{formatPrice(Number(item.amount), item.currency)}</p>
                                <Button size="sm" variant={overdue ? "default" : "outline"} className="max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1" onClick={() => setPayTarget(item)}>
                                    {t("instalments.pay", "Pay now")}
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            </section>

            {payTarget && (
                <PurchaseDialog
                    open={!!payTarget}
                    onOpenChange={(open) => {
                        if (!open) setPayTarget(null);
                    }}
                    type="course"
                    mode="instalment-pay"
                    instalmentScheduleId={payTarget.schedule_id}
                    instalmentNumber={payTarget.instalment_number}
                    dueDate={payTarget.due_date}
                    item={{
                        id: payTarget.course_id,
                        title: payTarget.course_title,
                        price: Number(payTarget.amount),
                        currency: payTarget.currency,
                    }}
                    onSuccess={() => {
                        setPayTarget(null);
                        fetchPending();
                    }}
                />
            )}
        </>
    );
}
