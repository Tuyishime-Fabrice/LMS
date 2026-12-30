import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Field } from "@/components/shell/page";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      toast.error("Please enter your email address");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });

      if (error) throw error;

      setSentTo(normalizedEmail);
      toast.success("Password reset link sent. Please check your email.");
    } catch (error: any) {
      toast.error(error.message || "Failed to send password reset email");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={sentTo ? "Check your email" : "Forgot your password?"}
      lead={
        sentTo ? (
          <>We sent a reset link to <strong className="font-semibold text-forest">{sentTo}</strong>. Open it to create a new password.</>
        ) : "Enter the email of your account and we will send you a reset link."
      }
      backTo="/auth"
      backLabel="Back to sign in"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Email" htmlFor="reset-email">
          <Input id="reset-email" type="email" autoComplete="email" className="h-11" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </Field>
        <Button type="submit" size="lg" variant={sentTo ? "outline" : "default"} className="w-full" disabled={loading}>
          {loading ? "Sending..." : sentTo ? "Send the link again" : "Send reset link"}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default ForgotPassword;
