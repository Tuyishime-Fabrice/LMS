import { useEffect, useState, type ReactNode } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, CreditCard, Smartphone, X, type LucideIcon } from "lucide-react";
import { format } from "date-fns";
import { PlusMark } from "@/components/brand/Logo";
import { Field } from "@/components/shell/page";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { beginPaymentSignUp } from "@/lib/coursePaymentReturn";
import {
    initiatePayment,
    checkPaymentStatus,
    validateCoupon,
    formatPrice,
    type PaymentMethod,
    type CouponValidationResult,
} from "@/services/paymentService";
import type { EarlyBirdState } from "@/lib/earlyBirdPricing";

const PAYMENT_GATEWAY = "xentripay" as const;

/**
 * Card payments require activation in the XentriPay merchant dashboard.
 * Set VITE_CARD_PAYMENT_ENABLED=true in .env to re-enable once activated.
 */
const CARD_PAYMENT_ENABLED = import.meta.env.VITE_CARD_PAYMENT_ENABLED === "true";

interface PurchaseDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    type: "course" | "bundle";
    item: {
        id: string;
        title: string;
        price: number;
        currency: string;
        thumbnail_url?: string;
    };
    onSuccess?: () => void;
    earlyBird?: EarlyBirdState | null;
    instalmentAvailable?: boolean;
    cohortId?: string;
    fullPrice?: number;
    depositPercent?: number;
    mode?: "purchase" | "instalment-pay";
    instalmentScheduleId?: string;
    instalmentNumber?: number;
    dueDate?: string;
}

type PaymentStep = "method" | "confirming" | "processing" | "success" | "failed";

export function PurchaseDialog({
    open,
    onOpenChange,
    type,
    item,
    onSuccess,
    earlyBird,
    instalmentAvailable = false,
    cohortId,
    fullPrice,
    depositPercent = 50,
    mode = "purchase",
    instalmentScheduleId,
    instalmentNumber,
    dueDate,
}: PurchaseDialogProps) {
    const { user, profile, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const [step, setStep] = useState<PaymentStep>("method");
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("momo");
    const [paymentTrack, setPaymentTrack] = useState<"full" | "instalment">("full");
    const [checkoutStartedAt, setCheckoutStartedAt] = useState<string | null>(null);
    const [phone, setPhone] = useState("");
    const [couponInput, setCouponInput] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null);
    const [couponLoading, setCouponLoading] = useState(false);
    const [referenceId, setReferenceId] = useState<string | null>(null);
    const [gatewayMessage, setGatewayMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pollCount, setPollCount] = useState(0);

    const needsPhone = paymentMethod === "momo" || (paymentMethod === "card" && CARD_PAYMENT_ENABLED);
    const listPrice = fullPrice ?? item.price;
    const isInstalmentDeposit = mode === "purchase" && paymentTrack === "instalment";
    const chargeBase = isInstalmentDeposit
        ? Math.round(listPrice * depositPercent / 100)
        : mode === "instalment-pay"
          ? item.price
          : listPrice;
    const displayAmount = appliedCoupon?.finalAmount ?? chargeBase;
    const displayCurrency = appliedCoupon?.currency ?? item.currency;
    const showCoupons = mode === "purchase";
    const showPaymentPlan = instalmentAvailable && type === "course" && mode === "purchase";

    useEffect(() => {
        if (open) {
            setStep("method");
            setPaymentMethod("momo");
            setPaymentTrack("full");
            setCheckoutStartedAt(new Date().toISOString());
            setPhone("");
            setCouponInput("");
            setAppliedCoupon(null);
            setReferenceId(null);
            setGatewayMessage(null);
            setError(null);
            setPollCount(0);
        }
    }, [open]);

    useEffect(() => {
        if (step !== "confirming" || !referenceId) return;

        const interval = setInterval(async () => {
            const status = await checkPaymentStatus(referenceId, PAYMENT_GATEWAY);

            if (status.data?.status === "success") {
                setStep("success");
                clearInterval(interval);
            } else if (status.data?.status === "failed") {
                setStep("failed");
                setError("Payment was not completed. Please try again.");
                clearInterval(interval);
            }

            setPollCount((prev) => {
                if (prev >= 60) {
                    clearInterval(interval);
                    return prev;
                }
                return prev + 1;
            });
        }, 5000);

        return () => clearInterval(interval);
    }, [step, referenceId]);

    const handleApplyCoupon = async () => {
        if (!couponInput.trim()) {
            setError("Enter a coupon code");
            return;
        }

        setCouponLoading(true);
        setError(null);

        const result = await validateCoupon({
            code: couponInput,
            type,
            itemId: item.id,
            checkoutStartedAt: checkoutStartedAt || undefined,
            paymentTrack: paymentTrack === "instalment" ? "instalment" : "full",
            cohortId,
        });

        setCouponLoading(false);

        if (result.success && result.valid) {
            setAppliedCoupon(result);
        } else {
            setAppliedCoupon(null);
            setError(result.error || "Invalid coupon code");
        }
    };

    const handleRemoveCoupon = () => {
        setAppliedCoupon(null);
        setCouponInput("");
        setError(null);
    };

    const handleInitiatePayment = async () => {
        if (!user) {
            const target = type === "course"
                ? `/course/${item.id}${cohortId ? `?cohort=${encodeURIComponent(cohortId)}` : ""}`
                : `/bundles?bundle=${encodeURIComponent(item.id)}`;
            onOpenChange(false);
            navigate(beginPaymentSignUp(target));
            return;
        }

        if (needsPhone && !phone.trim()) {
            setError("Please enter your phone number");
            return;
        }

        if (showCoupons && couponInput.trim() && !appliedCoupon) {
            setError("Click Apply to validate your coupon before paying");
            return;
        }

        setError(null);
        setGatewayMessage(null);
        setStep("processing");

        const result = await initiatePayment({
            type,
            itemId: item.id,
            email: user.email || "",
            name: profile?.full_name || user.email || "Student",
            phone: needsPhone ? phone : undefined,
            paymentMethod,
            gateway: PAYMENT_GATEWAY,
            couponCode: showCoupons ? appliedCoupon?.code || undefined : undefined,
            checkoutStartedAt: checkoutStartedAt || undefined,
            paymentTrack: paymentTrack === "instalment" ? "instalment" : "full",
            cohortId,
            instalmentScheduleId,
        });

        if (result.success && result.freeCheckout) {
            setReferenceId(result.referenceId || null);
            setStep("success");
            return;
        }

        if (result.success && result.referenceId) {
            setReferenceId(result.referenceId);
            setGatewayMessage(
                result.confirmationMessage ||
                    result.message ||
                    (paymentMethod === "momo"
                        ? "Approve the payment prompt on your phone to continue."
                        : "Complete your payment on the secure checkout page."),
            );
            setStep("confirming");

            if (paymentMethod === "card") {
                const redirectUrl = result.redirectUrl;
                if (redirectUrl) {
                    window.location.href = redirectUrl;
                    return;
                }
            }
        } else {
            if (result.referenceId) setReferenceId(result.referenceId);
            setStep("failed");
            setError(result.error || "Failed to initiate payment");
        }
    };

    const dueNow = appliedCoupon?.discountAmount ? formatPrice(displayAmount, displayCurrency) : formatPrice(chargeBase, item.currency);
    const titles: Record<PaymentStep, string> = {
        method: mode === "instalment-pay" ? `Pay instalment ${instalmentNumber ?? ""}` : type === "bundle" ? "Buy this bundle" : "Buy this course",
        processing: "Starting your payment",
        confirming: "Confirm your payment",
        success: "Payment complete",
        failed: "Payment failed",
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{titles[step]}</DialogTitle>
                    <DialogDescription>
                        {item.title}
                        {mode === "instalment-pay" && dueDate && <span className="block">Due {format(new Date(dueDate), "d MMMM yyyy")}</span>}
                    </DialogDescription>
                </DialogHeader>

                {(step === "method" || step === "confirming") && (
                    <dl className="tabular space-y-2 rounded-lg bg-leaf px-4 py-3.5 text-sm text-slate-green">
                        {earlyBird?.active && (
                            <SummaryRow label="Early bird price">
                                <s className="mr-2 text-muted-foreground">{formatPrice(earlyBird.regularPrice, item.currency)}</s>
                                {formatPrice(earlyBird.price, item.currency)}
                            </SummaryRow>
                        )}
                        {isInstalmentDeposit && <SummaryRow label="Full course price">{formatPrice(listPrice, item.currency)}</SummaryRow>}
                        {isInstalmentDeposit && <SummaryRow label={`Deposit (${depositPercent}%)`}>{formatPrice(chargeBase, item.currency)}</SummaryRow>}
                        {appliedCoupon?.discountAmount ? (
                            <>
                                {!isInstalmentDeposit && <SummaryRow label="Subtotal">{formatPrice(chargeBase, item.currency)}</SummaryRow>}
                                <SummaryRow label={`Coupon ${appliedCoupon.code}`}>-{formatPrice(appliedCoupon.discountAmount, displayCurrency)}</SummaryRow>
                            </>
                        ) : null}
                        <div className="flex items-baseline justify-between gap-4 text-forest [&:not(:first-child)]:border-t [&:not(:first-child)]:border-forest/10 [&:not(:first-child)]:pt-2.5">
                            <dt className="font-semibold">{isInstalmentDeposit ? "Due now" : "Total"}</dt>
                            <dd className="font-display text-xl font-semibold tracking-[-0.02em]">{dueNow}</dd>
                        </div>
                    </dl>
                )}

                {step === "method" && (
                    <form onSubmit={(event) => { event.preventDefault(); void handleInitiatePayment(); }} className="space-y-6">
                        {showPaymentPlan && (
                            <fieldset>
                                <legend className="mb-2 text-sm font-semibold text-forest">Payment plan</legend>
                                <div className="grid grid-cols-2 gap-3">
                                    {([["full", "Pay in full", "One payment today"], ["instalment", "Instalments", "Deposit now, then monthly"]] as const).map(([value, label, detail]) => (
                                        <label key={value} className="choice !gap-0 flex-col">
                                            <input
                                                type="radio"
                                                name="payment-plan"
                                                className="sr-only"
                                                checked={paymentTrack === value}
                                                onChange={() => {
                                                    setPaymentTrack(value);
                                                    setAppliedCoupon(null);
                                                    setCouponInput("");
                                                }}
                                            />
                                            <span className="text-sm font-semibold text-forest">{label}</span>
                                            <span className="text-meta">{detail}</span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        )}

                        <fieldset>
                            <legend className="mb-2 text-sm font-semibold text-forest">Payment method</legend>
                            <div className="space-y-2.5">
                                <label className="choice items-center">
                                    <input type="radio" name="payment-method" className="sr-only" checked={paymentMethod === "momo"} onChange={() => setPaymentMethod("momo")} />
                                    <Smartphone className="h-5 w-5 shrink-0 text-eucalyptus" aria-hidden />
                                    <span>
                                        <span className="block text-sm font-semibold text-forest">Mobile money</span>
                                        <span className="block text-meta">MTN MoMo or Airtel in Rwanda, RWF only</span>
                                    </span>
                                </label>
                                <label className="choice items-center">
                                    <input
                                        type="radio"
                                        name="payment-method"
                                        className="sr-only"
                                        disabled={!CARD_PAYMENT_ENABLED}
                                        checked={paymentMethod === "card"}
                                        onChange={() => setPaymentMethod("card")}
                                    />
                                    <CreditCard className="h-5 w-5 shrink-0 text-eucalyptus" aria-hidden />
                                    <span className="min-w-0 flex-1">
                                        <span className={cn("block text-sm font-semibold", CARD_PAYMENT_ENABLED ? "text-forest" : "text-muted-foreground")}>Card</span>
                                        <span className="block text-meta">{CARD_PAYMENT_ENABLED ? "Visa or Mastercard through XentriPay" : "Not available yet"}</span>
                                    </span>
                                </label>
                            </div>
                        </fieldset>

                        {needsPhone && (
                            <Field
                                label={paymentMethod === "momo" ? "Mobile money number" : "Phone number"}
                                htmlFor="phone"
                                hint={paymentMethod === "momo" ? "A Rwandan MTN or Airtel number." : "Any number, with its country code if outside Rwanda."}
                            >
                                <Input
                                    id="phone"
                                    type="tel"
                                    autoComplete="tel"
                                    className="h-11"
                                    placeholder={paymentMethod === "momo" ? "0788 123 456" : "+1 555 123 4567"}
                                    value={phone}
                                    onChange={(event) => setPhone(event.target.value)}
                                />
                            </Field>
                        )}

                        {showCoupons && (
                            <Field label="Coupon code (optional)" htmlFor="coupon" hint={appliedCoupon?.valid ? "Coupon applied." : undefined}>
                                <div className="flex gap-2">
                                    <Input
                                        id="coupon"
                                        className="h-11 uppercase"
                                        value={couponInput}
                                        onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                                        disabled={!!appliedCoupon?.valid}
                                    />
                                    {appliedCoupon?.valid ? (
                                        <Button type="button" variant="outline" className="h-11" onClick={handleRemoveCoupon}>Remove</Button>
                                    ) : (
                                        <Button type="button" variant="outline" className="h-11" onClick={handleApplyCoupon} disabled={couponLoading || !couponInput.trim()}>
                                            {couponLoading ? "Checking..." : "Apply"}
                                        </Button>
                                    )}
                                </div>
                            </Field>
                        )}

                        {error && <p role="alert" className="rounded-lg bg-destructive-surface px-4 py-3 text-sm font-medium text-destructive-ink">{error}</p>}

                        <Button type="submit" size="lg" className="w-full" disabled={authLoading}>
                            {displayAmount <= 0 && appliedCoupon?.valid ? "Confirm free enrolment" : `Pay ${formatPrice(displayAmount, displayCurrency)}`}
                        </Button>
                    </form>
                )}

                {step === "processing" && <PaymentState animated>This takes a few seconds.</PaymentState>}

                {step === "confirming" && (
                    <PaymentState animated reference={referenceId}>
                        <span className="block font-semibold text-forest">
                            {paymentMethod === "momo" ? "Approve the request on your phone" : "Finish on the card checkout page"}
                        </span>
                        <span className="mt-1 block">
                            {gatewayMessage || (paymentMethod === "momo"
                                ? "Open mobile money and approve the request to complete your purchase."
                                : "Enter your card details there to confirm your purchase.")}
                        </span>
                        <span className="mt-3 block text-muted-foreground" role="status">Waiting for confirmation...</span>
                    </PaymentState>
                )}

                {step === "success" && (
                    <PaymentState icon={Check}>
                        You are enrolled. All the lessons in this {type} are open to you.
                        <Button size="lg" className="mt-6 w-full" onClick={() => { onOpenChange(false); onSuccess?.(); }}>Start learning</Button>
                    </PaymentState>
                )}

                {step === "failed" && (
                    <PaymentState icon={X} reference={referenceId}>
                        <span role="alert" className="block font-medium text-destructive-ink">{error || "Something went wrong. Please try again."}</span>
                        <span className="mt-1 block">If it keeps happening, contact support{referenceId ? " with the reference below" : ""}.</span>
                        <span className="mt-6 grid grid-cols-2 gap-3">
                            <Button size="lg" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                            <Button size="lg" onClick={() => { setStep("method"); setError(null); }}>Try again</Button>
                        </span>
                    </PaymentState>
                )}
            </DialogContent>
        </Dialog>
    );
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
    return <div className="flex items-baseline justify-between gap-4"><dt>{label}</dt><dd>{children}</dd></div>;
}

/** What happens between pressing Pay and starting the course. */
function PaymentState({ icon: Icon, animated = false, reference, children }: { icon?: LucideIcon; animated?: boolean; reference?: string | null; children: ReactNode }) {
    return (
        <div className="py-4 text-center text-sm leading-6 text-slate-green">
            {animated && <PlusMark animated className="mx-auto mb-6 h-10" />}
            {Icon && (
                <span className={cn("mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-lg", Icon === Check ? "bg-lime text-forest" : "bg-destructive-surface text-destructive")}>
                    <Icon className="h-6 w-6" aria-hidden />
                </span>
            )}
            <div>{children}</div>
            {reference && <p className="mt-5 text-meta">Reference {reference}</p>}
        </div>
    );
}
