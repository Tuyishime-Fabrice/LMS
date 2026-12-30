import { readBrowserStorage, writeBrowserStorage, removeBrowserStorage } from "@/lib/browserStorage";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { authContinuationUrl } from "@/lib/coursePaymentReturn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { GraduationCap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { GoogleButton, LastUsed } from "@/components/auth/GoogleButton";
import { PasswordInput } from "@/components/ui/password-input";
import { Field } from "@/components/shell/page";
import { Presentation } from "lucide-react";

type UserRole = "student" | "teacher";

const AUTH_METHOD_KEY = "lastAuthMethod";
const PENDING_VERIFICATION_EMAIL_KEY = "pendingVerificationEmail";

const SignUp = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>("student");
  const [lastAuthMethod, setLastAuthMethod] = useState<string | null>(null);

  useEffect(() => {
    // Check localStorage for last used auth method
    const savedMethod = readBrowserStorage("local", AUTH_METHOD_KEY);
    setLastAuthMethod(savedMethod);
  }, []);

  const handleGoogleAuth = async () => {
    try {
      // Save auth method before redirect
      writeBrowserStorage("local", AUTH_METHOD_KEY, "google");
      
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${authContinuationUrl(`/auth/callback?role=${selectedRole}`)}`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) {
        toast.error(error.message);
      }
    } catch (error: any) {
      toast.error(error.message || "An error occurred with Google authentication");
    }
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;
    const fullName = formData.get("fullName") as string;

    if (password !== confirmPassword) {
      toast.error(t('signUp.passwordsDoNotMatch'));
      setLoading(false);
      return;
    }

    try {
      // First, check if email already exists in profiles table
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("email")
        .eq("email", email.toLowerCase())
        .maybeSingle();

      if (existingProfile) {
        toast.error(
          t('signUp.emailAlreadyExists', 'This email is already registered. Please sign in instead.'),
          {
            duration: 5000,
            action: {
              label: t('signUp.goToLogin', 'Sign In'),
              onClick: () => navigate(authContinuationUrl("/auth")),
            },
          }
        );
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}${authContinuationUrl("/auth/callback")}`,
          data: {
            full_name: fullName,
            role: selectedRole,
          },
        },
      });

      if (error) {
        if (error.message.includes("already registered") || error.message.includes("User already registered")) {
          toast.error(
            t('signUp.emailAlreadyExists', 'This email is already registered. Please sign in instead.'),
            {
              duration: 5000,
              action: {
                label: t('signUp.goToLogin', 'Sign In'),
                onClick: () => navigate(authContinuationUrl("/auth")),
              },
            }
          );
        } else {
          toast.error(error.message);
        }
        return;
      }

      if (data.user) {
        writeBrowserStorage("local", AUTH_METHOD_KEY, "email");
        if (!data.session) {
          writeBrowserStorage("session", PENDING_VERIFICATION_EMAIL_KEY, email);
          toast.success("Check your email to verify your account and continue.");
          navigate(authContinuationUrl("/verify-email"));
          return;
        }

        removeBrowserStorage("session", PENDING_VERIFICATION_EMAIL_KEY);
        toast.success("Account created! Complete your profile to continue.");
        navigate(authContinuationUrl(selectedRole === "teacher" ? "/teacher/onboarding" : "/onboarding"));
      }
    } catch (error: any) {
      console.error("Signup error:", error);
      toast.error(error.message || "An error occurred during signup");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={t("signUp.createYourAccount", "Create your account")}
      lead={t("signUp.lead", "One account for your courses, classes and certificates.")}
      footer={
        <>
          {t("signUp.alreadyHaveAccount")}{" "}
          <Link to={authContinuationUrl("/auth")} className="link font-semibold">{t("auth.signIn")}</Link>
        </>
      }
    >
      <fieldset className="mb-6">
        <legend className="mb-2 text-sm font-semibold text-forest">{t("signUp.iAmA", "I am joining as a")}</legend>
        <div className="grid grid-cols-2 gap-3">
          {roles.map((role) => (
            <label key={role.value} className="flex cursor-pointer flex-col rounded-lg border border-input bg-card px-4 py-3.5 transition-colors hover:border-eucalyptus has-[:checked]:border-forest has-[:checked]:bg-leaf/60 has-[:checked]:shadow-[inset_0_0_0_1px_hsl(var(--forest))] has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-forest/15">
              <input type="radio" name="role" className="sr-only" checked={selectedRole === role.value} onChange={() => setSelectedRole(role.value)} />
              <role.icon className="mb-2.5 h-5 w-5 text-eucalyptus" aria-hidden />
              <span className="text-sm font-semibold text-forest">{t(`signUp.${role.value}`)}</span>
              <span className="mt-0.5 text-meta">{t(role.detailKey, role.detail)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <GoogleButton label={t("signUp.signUpWithGoogle")} lastUsed={lastAuthMethod === "google"} onClick={handleGoogleAuth} />

      <form onSubmit={handleSignUp} className="space-y-5">
        <Field label={t("signUp.name")} htmlFor="fullName">
          <Input id="fullName" name="fullName" type="text" autoComplete="name" className="h-11" required />
        </Field>
        <Field label={t("signUp.email")} htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" className="h-11" required />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("signUp.password")} htmlFor="password">
            <PasswordInput id="password" name="password" autoComplete="new-password" className="h-11" required minLength={6} />
          </Field>
          <Field label={t("signUp.confirmPassword")} htmlFor="confirmPassword">
            <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" className="h-11" required minLength={6} />
          </Field>
        </div>
        <Button type="submit" size="lg" className="relative w-full" disabled={loading}>
          {loading ? t("signUp.creatingAccount") : t("signUp.createAccount")}
          {lastAuthMethod === "email" && <LastUsed />}
        </Button>
      </form>
    </AuthLayout>
  );
};

const roles = [
  { value: "student", icon: GraduationCap, detailKey: "signUp.studentDetail", detail: "Take courses and earn certificates" },
  { value: "teacher", icon: Presentation, detailKey: "signUp.teacherDetail", detail: "Create courses and run cohorts" },
] as const;

export default SignUp;
