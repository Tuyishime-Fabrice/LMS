import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordInput } from "@/components/ui/password-input";
import { Field, SkeletonBlock } from "@/components/shell/page";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    let mounted = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === "PASSWORD_RECOVERY" || session?.user) {
        setHasRecoverySession(true);
        setSessionError("");
        setCheckingSession(false);
      }
    });

    const prepareRecoverySession = async () => {
      try {
        const code = new URLSearchParams(window.location.search).get("code");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        }

        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (!mounted) return;

        if (data.session?.user) {
          setHasRecoverySession(true);
          setSessionError("");
        } else {
          setHasRecoverySession(false);
          setSessionError("This reset link is invalid or has expired. Please request a new link.");
        }
      } catch (error: any) {
        if (!mounted) return;
        setHasRecoverySession(false);
        setSessionError(error.message || "Unable to verify your reset link.");
      } finally {
        if (mounted) {
          setCheckingSession(false);
        }
      }
    };

    prepareRecoverySession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleUpdatePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      toast.success("Password updated successfully. Please sign in again.");
      await supabase.auth.signOut();
      navigate("/auth", { replace: true });
    } catch (error: any) {
      toast.error(error.message || "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <AuthLayout title="Create a new password" lead="Checking your reset link...">
        <div className="space-y-4" aria-busy="true"><SkeletonBlock className="h-11" /><SkeletonBlock className="h-11" /></div>
      </AuthLayout>
    );
  }

  if (!hasRecoverySession) {
    return (
      <AuthLayout title="This reset link does not work" lead={sessionError} backTo="/auth" backLabel="Back to sign in">
        <Button size="lg" className="w-full" onClick={() => navigate("/forgot-password")}>Request a new reset link</Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create a new password" lead="Use at least 6 characters." backTo="/auth" backLabel="Back to sign in">
      <form onSubmit={handleUpdatePassword} className="space-y-5">
        <Field label="New password" htmlFor="new-password">
          <PasswordInput id="new-password" autoComplete="new-password" className="h-11" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm-new-password">
          <PasswordInput id="confirm-new-password" autoComplete="new-password" className="h-11" minLength={6} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading ? "Updating..." : "Update password"}</Button>
      </form>
    </AuthLayout>
  );
};

export default ResetPassword;
