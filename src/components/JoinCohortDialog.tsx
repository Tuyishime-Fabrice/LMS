import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Check, Users } from "lucide-react";
import { EmptyState, Field, SkeletonBlock, StatusPill } from "@/components/shell/page";
import { useTranslation } from "react-i18next";
import { formatPrice } from "@/services/paymentService";

interface Cohort {
  id: string;
  name: string;
  description?: string;
  course_id: string;
  teacher_id: string;
  start_date?: string;
  end_date?: string;
  max_students: number;
  is_active?: boolean;
  price?: number | null;
  currency?: string | null;
  requires_payment?: boolean;
  instalment_enabled?: boolean;
  isAlreadyIn?: boolean;
  hasPendingRequest?: boolean;
  courses?: {
    id: string;
    title: string;
  };
  profiles?: {
    full_name: string;
  };
  _count?: {
    enrollments: number;
  };
}

interface JoinCohortDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function JoinCohortDialog({ open, onOpenChange }: JoinCohortDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCohort, setSelectedCohort] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [paymentTrack, setPaymentTrack] = useState<"full" | "instalment" | "scholarship">("full");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      fetchCohorts();
    }
  }, [open]);

  const fetchCohorts = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch active cohorts from the cohorts table (created by teachers)
      const { data: cohortsData, error: cohortsError } = await supabase
        .from("cohorts")
        .select(`
          id,
          name,
          description,
          course_id,
          teacher_id,
          max_students,
          is_active,
          price,
          currency,
          requires_payment,
          instalment_enabled,
          courses (
            id,
            title
          ),
          profiles:teacher_id (
            full_name
          )
        `)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (cohortsError) {
        console.error("Error fetching cohorts:", cohortsError);
        // If cohorts table doesn't exist, show empty state
        setCohorts([]);
        return;
      }

      // Check which cohorts the student is already in (via course_enrollments)
      const { data: myEnrollments } = await supabase
        .from("course_enrollments")
        .select("cohort_name")
        .eq("student_id", user.id)
        .not("cohort_name", "is", null);

      const myCohortNames = new Set(
        (myEnrollments || []).map(e => e.cohort_name)
      );

      // Check for pending join requests
      const { data: myRequests } = await supabase
        .from("cohort_join_requests")
        .select("cohort_id, status")
        .eq("student_id", user.id);

      const pendingRequests = new Set(
        (myRequests || [])
          .filter(r => r.status === "pending")
          .map(r => r.cohort_id)
      );

      // Get student counts for each cohort
      const cohortsWithCounts = await Promise.all(
        (cohortsData || []).map(async (cohort) => {
          const { count } = await supabase
            .from("course_enrollments")
            .select("*", { count: "exact", head: true })
            .eq("cohort_name", cohort.name);

          return {
            ...cohort,
            isAlreadyIn: myCohortNames.has(cohort.name),
            hasPendingRequest: pendingRequests.has(cohort.id),
            _count: { enrollments: count || 0 }
          };
        })
      );

      setCohorts(cohortsWithCounts);
    } catch (error: any) {
      console.error("Error fetching cohorts:", error);
      toast.error(t("common.error"), {
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRequest = async () => {
    if (!selectedCohort) {
      toast.error(t("cohort.selectCohort"));
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("cohort_join_requests")
        .insert({
          cohort_id: selectedCohort,
          student_id: user.id,
          message: message.trim() || null,
          status: "pending",
          payment_track: paymentTrack,
        });

      if (error) {
        if (error.code === "23505") {
          toast.error(t("cohort.alreadyRequested"));
        } else {
          throw error;
        }
        return;
      }

      const cohort = cohorts.find((c) => c.id === selectedCohort);

      toast.success(t("cohort.requestSent"), {
        description:
          cohort?.requires_payment && paymentTrack === "full" && cohort.course_id
            ? "Complete payment on the course page while your request is reviewed."
            : undefined,
      });

      if (cohort?.requires_payment && paymentTrack === "full" && cohort.course_id) {
        navigate(`/course/${cohort.course_id}?cohort=${cohort.id}`);
      }

      setMessage("");
      setPaymentTrack("full");
      setSelectedCohort(null);
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error submitting join request:", error);
      toast.error(t("common.error"), {
        description: error.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const selected = cohorts.find((cohort) => cohort.id === selectedCohort);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("cohort.joinCohort")}</DialogTitle>
          <DialogDescription>{t("cohort.browseAndRequest")}</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-3" aria-busy="true"><SkeletonBlock className="h-24" /><SkeletonBlock className="h-24" /></div>
        ) : cohorts.length === 0 ? (
          <EmptyState bare icon={Users} title={t("cohort.noCohortsAvailable")} className="py-8" />
        ) : (
          <form onSubmit={(event) => { event.preventDefault(); void handleJoinRequest(); }} className="space-y-6">
            <fieldset className="space-y-3">
              <legend className="sr-only">{t("cohort.selectCohort")}</legend>
              {cohorts.map((cohort) => {
                const seats = cohort.max_students || 30;
                const spotsLeft = seats - (cohort._count?.enrollments || 0);
                const isFull = spotsLeft <= 0;
                return (
                  <label key={cohort.id} className="choice items-start">
                    <input
                      type="radio"
                      name="cohort"
                      className="sr-only"
                      disabled={isFull || cohort.isAlreadyIn || cohort.hasPendingRequest}
                      checked={selectedCohort === cohort.id}
                      onChange={() => setSelectedCohort(cohort.id)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <span className="text-card-title">{cohort.name}</span>
                        {cohort.isAlreadyIn ? <StatusPill tone="green" icon={Check}>{t("cohort.alreadyInCohort")}</StatusPill>
                          : cohort.hasPendingRequest ? <StatusPill tone="amber">{t("cohort.requested", "Request sent")}</StatusPill>
                          : isFull ? <StatusPill>{t("cohort.full")}</StatusPill>
                          : <StatusPill>{spotsLeft} {t("cohort.spotsLeft")}</StatusPill>}
                      </span>
                      <span className="mt-0.5 block text-meta">{[cohort.courses?.title, cohort.profiles?.full_name].filter(Boolean).join(" · ")}</span>
                      {cohort.description && <span className="mt-2 block text-sm leading-6 text-slate-green">{cohort.description}</span>}
                    </span>
                  </label>
                );
              })}
            </fieldset>

            {selected && !selected.isAlreadyIn && !selected.hasPendingRequest && (
              <div className="space-y-5 border-t pt-5">
                {selected.requires_payment && !!selected.price && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold text-forest">
                      {t("cohort.howToPay", "How do you want to pay {{price}}?", { price: formatPrice(Number(selected.price), selected.currency || "RWF") })}
                    </legend>
                    <div className="space-y-2">
                      {paymentTracks.filter((track) => track.value !== "instalment" || selected.instalment_enabled).map((track) => (
                        <label key={track.value} className="choice items-center">
                          <input type="radio" name="payment-track" className="sr-only" checked={paymentTrack === track.value} onChange={() => setPaymentTrack(track.value)} />
                          <span>
                            <span className="block text-sm font-semibold text-forest">{t(`cohort.track.${track.value}`, track.label)}</span>
                            <span className="block text-meta">{t(`cohort.track.${track.value}Detail`, track.detail)}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <Field label={t("cohort.messageOptional")} htmlFor="cohort-message">
                  <Textarea id="cohort-message" rows={3} placeholder={t("cohort.messagePlaceholder")} value={message} onChange={(event) => setMessage(event.target.value)} />
                </Field>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
              <Button type="submit" disabled={submitting || !selected}>{submitting ? t("common.sending") : t("cohort.sendRequest")}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

const paymentTracks = [
  { value: "full", label: "Pay in full", detail: "You pay on the course page while your request is reviewed" },
  { value: "instalment", label: "Instalments", detail: "A deposit first, then monthly payments" },
  { value: "scholarship", label: "Scholarship", detail: "Apply separately on the course page" },
] as const;
