import { readBrowserStorage } from "@/lib/browserStorage";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { authContinuationUrl } from "@/lib/coursePaymentReturn";
import { AuthLayout } from "@/components/auth/AuthLayout";

const PENDING_VERIFICATION_EMAIL_KEY = "pendingVerificationEmail";

const VerifyEmail = () => {
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    const storedEmail = readBrowserStorage("session", PENDING_VERIFICATION_EMAIL_KEY) || "";
    setEmail(storedEmail);
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => {
      setCooldown((current) => current - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (!email) {
      toast.error("We couldn't find the email address to resend to. Please try signing up or signing in again.");
      return;
    }

    setResending(true);

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: `${window.location.origin}${authContinuationUrl("/auth/callback")}`,
        },
      });

      if (error) {
        throw error;
      }

      setCooldown(30);
      toast.success(`Verification email sent again to ${email}.`);
    } catch (error: any) {
      console.error("Verification resend error:", error);
      toast.error(error.message || "Failed to resend verification email.");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your email"
      lead={email ? <>We sent a link to <strong className="font-semibold text-forest">{email}</strong>.</> : "We sent a link to your inbox."}
      backTo={authContinuationUrl("/auth")}
      backLabel="Back to sign in"
    >
      <ol className="surface divide-y">
        {[
          ["Open the email", "If you cannot see it, look in your spam or junk folder."],
          ["Click the verification link", "It confirms that the address is yours."],
          ["Complete your profile", "You are taken there right after."],
        ].map(([step, detail], index) => (
          <li key={step} className="flex gap-4 px-5 py-4">
            <span className="tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-leaf text-sm font-semibold text-forest" aria-hidden>{index + 1}</span>
            <span>
              <span className="block text-sm font-semibold leading-7 text-forest">{step}</span>
              <span className="block text-sm leading-6 text-muted-foreground">{detail}</span>
            </span>
          </li>
        ))}
      </ol>
      <Button size="lg" variant="outline" className="mt-6 w-full" onClick={handleResend} disabled={resending || cooldown > 0}>
        {resending ? "Sending..." : cooldown > 0 ? `Send again in ${cooldown}s` : "Send the email again"}
      </Button>
    </AuthLayout>
  );
};

export default VerifyEmail;
