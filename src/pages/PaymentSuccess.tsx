import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Check, X } from "lucide-react";
import { PlusMark } from "@/components/brand/Logo";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { checkPaymentStatus } from "@/services/paymentService";
import { cn } from "@/lib/utils";

const PaymentSuccess = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const ref = searchParams.get("ref");
    const [status, setStatus] = useState<"checking" | "success" | "failed" | "pending">("checking");

    useEffect(() => {
        if (!ref) {
            setStatus("failed");
            return;
        }

        const checkStatus = async () => {
            try {
                const result = await checkPaymentStatus(ref);
                if (result.data?.status === "success") {
                    setStatus("success");
                } else if (result.data?.status === "failed") {
                    setStatus("failed");
                } else {
                    setStatus("pending");
                    // Keep polling every 5 seconds for up to 2 minutes
                    const interval = setInterval(async () => {
                        const r = await checkPaymentStatus(ref);
                        if (r.data?.status === "success") {
                            setStatus("success");
                            clearInterval(interval);
                        } else if (r.data?.status === "failed") {
                            setStatus("failed");
                            clearInterval(interval);
                        }
                    }, 5000);

                    setTimeout(() => clearInterval(interval), 120000);
                }
            } catch {
                setStatus("pending");
            }
        };

        checkStatus();
    }, [ref]);

    const view = {
        checking: { icon: null, title: "Checking your payment", body: "This takes a few seconds. Keep this page open." },
        success: { icon: <Check className="h-6 w-6" />, title: "Payment received", body: "You are enrolled. All course content is open to you now." },
        pending: { icon: null, title: "Payment processing", body: "Your payment is on its way. We will enrol you automatically once it is confirmed." },
        failed: {
            icon: <X className="h-6 w-6" />, title: "Payment not completed",
            body: ref ? "There was an issue processing your payment. Please try again." : "This payment reference is not valid. Please try purchasing again.",
        },
    }[status];

    return (
        <SiteLayout>
            <div className="mx-auto w-full max-w-lg px-5 py-16 sm:py-24">
                <div className="surface p-8 text-center sm:p-10" aria-live="polite">
                    {view.icon ? (
                        <span className={cn("animate-confirm mx-auto flex h-14 w-14 items-center justify-center rounded-lg", status === "success" ? "bg-lime text-forest" : "bg-destructive-surface text-destructive-ink")}>
                            {view.icon}
                        </span>
                    ) : (
                        <PlusMark animated className="mx-auto h-14" />
                    )}
                    <h1 className="text-page-title mt-6">{view.title}</h1>
                    <p className="mx-auto mt-2 max-w-sm text-base leading-7 text-slate-green">{view.body}</p>

                    {status !== "checking" && (
                        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                            {status === "success" && (
                                <Button size="lg" onClick={() => navigate("/student/my-courses")}>Go to my courses</Button>
                            )}
                            <Button size="lg" variant={status === "failed" ? "default" : "outline"} onClick={() => navigate("/courses")}>
                                {status === "success" ? "Browse more courses" : "Back to courses"}
                            </Button>
                        </div>
                    )}
                    {ref && <p className="tabular mt-8 border-t pt-5 text-sm text-muted-foreground">Payment reference {ref}</p>}
                </div>
            </div>
        </SiteLayout>
    );
};

export default PaymentSuccess;
