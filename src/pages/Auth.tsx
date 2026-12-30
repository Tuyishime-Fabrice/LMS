import { readBrowserStorage, writeBrowserStorage } from "@/lib/browserStorage";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { authContinuationUrl, postAuthDestination } from "@/lib/coursePaymentReturn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import { useAppAuth } from "@/contexts/AuthContext";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { GoogleButton, LastUsed } from "@/components/auth/GoogleButton";
import { PasswordInput } from "@/components/ui/password-input";
import { Field } from "@/components/shell/page";

const AUTH_METHOD_KEY = "lastAuthMethod";

const Auth = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, profile, loading: authLoading } = useAppAuth();
  const [formLoading, setFormLoading] = useState(false);
  const [lastAuthMethod, setLastAuthMethod] = useState<string | null>(null);

  useEffect(() => {
    setLastAuthMethod(readBrowserStorage("local", AUTH_METHOD_KEY));
  }, []);

  /**
   * When AuthContext finishes loading and both user + profile are present,
   * navigate to the correct destination. This fires after handleSignIn triggers
   * signInWithPassword → onAuthStateChange → scheduleProfileFetch → setProfile.
   * We never fetch the profile manually here; the context owns that.
   */
  useEffect(() => {
    if (authLoading || !user || !profile) return;

    if (!profile.onboarding_completed && profile.role !== "admin") {
      toast.info("Please complete your profile setup");
    } else {
      toast.success(t('login.signedInSuccess'));
    }
    navigate(postAuthDestination(profile), { replace: true });
  }, [authLoading, user, profile, navigate, t]);

  const handleGoogleAuth = async () => {
    try {
      writeBrowserStorage("local", AUTH_METHOD_KEY, "google");
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${authContinuationUrl("/auth/callback")}`,
          queryParams: { access_type: 'offline', prompt: 'consent' },
        },
      });
      if (error) toast.error(error.message);
    } catch (error: any) {
      toast.error(error.message || "Google authentication failed");
    }
  };

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        if (error.message.includes("Invalid login credentials")) {
          toast.error(t('login.invalidCredentials'));
        } else if (error.message.includes("Email not confirmed")) {
          writeBrowserStorage("session", "pendingVerificationEmail", email);
          toast.info("Please verify your email to continue.");
          navigate(authContinuationUrl("/verify-email"));
        } else {
          toast.error(error.message);
        }
        return;
      }

      writeBrowserStorage("local", AUTH_METHOD_KEY, "email");
      // Sign-in succeeded. onAuthStateChange will fire SIGNED_IN → scheduleProfileFetch
      // (deferred with setTimeout 0, outside Supabase's lock) → setProfile → setLoading(false).
      // The useEffect above watching [user, profile] will then navigate automatically.
      // Keep formLoading true so the button stays disabled until navigation.
    } catch (error: any) {
      console.error("Sign-in error:", error);
      toast.error(error.message || "An error occurred during sign in");
    } finally {
      // Only clear formLoading on error paths; on success the component unmounts on navigate.
      if (!user) setFormLoading(false);
    }
  };

  const isLoading = formLoading || authLoading;

  return (
    <AuthLayout
      title={t("auth.signIn")}
      lead={t("login.lead", "Go back to your courses and classes.")}
      footer={
        <>
          {t("auth.dontHaveAccount")}{" "}
          <Link to={authContinuationUrl("/signup")} className="link font-semibold">{t("auth.signUp")}</Link>
        </>
      }
    >
      <GoogleButton label={t("auth.signInWithGoogle")} lastUsed={lastAuthMethod === "google"} disabled={isLoading} onClick={handleGoogleAuth} />

      <form onSubmit={handleSignIn} className="space-y-5">
        <Field label={t("auth.email")} htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" className="h-11" required disabled={isLoading} />
        </Field>
        <Field
          label={t("auth.password")}
          htmlFor="password"
        >
          <PasswordInput id="password" name="password" autoComplete="current-password" className="h-11" required minLength={6} disabled={isLoading} />
          <Link to="/forgot-password" className="link inline-block text-sm">{t("auth.forgotPassword")}</Link>
        </Field>
        <Button type="submit" size="lg" className="relative w-full" disabled={isLoading}>
          {isLoading ? `${t("auth.signIn")}...` : t("auth.signIn")}
          {lastAuthMethod === "email" && <LastUsed />}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Auth;
