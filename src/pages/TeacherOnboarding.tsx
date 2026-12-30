import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAppAuth } from "@/contexts/AuthContext";
import { authContinuationUrl, getPaymentReturnUrl, postAuthDestination } from "@/lib/coursePaymentReturn";
import { OnboardingLayout } from "@/components/auth/OnboardingLayout";
import { AvatarPicker } from "@/components/auth/AvatarPicker";
import { Field } from "@/components/shell/page";

const TeacherOnboarding = () => {
  const navigate = useNavigate();
  const { refreshProfile } = useAppAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    telephone: "",
    avatar: "",
  });

  useEffect(() => {
    checkUserAuth();
  }, []);

  const checkUserAuth = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate(authContinuationUrl("/auth"));
        return;
      }

      // Check if user role matches this onboarding type
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role, onboarding_completed")
        .eq("id", user.id)
        .single();

      // If profile doesn't exist yet, wait and try again
      if (error || !profile) {
        console.log("Profile not found, waiting for creation...");
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const { data: retryProfile } = await supabase
          .from("profiles")
          .select("role, onboarding_completed")
          .eq("id", user.id)
          .single();

        if (!retryProfile) {
          console.log("Profile still not found, allowing onboarding to continue");
          // Pre-fill email if available
          if (user.email) {
            setFormData(prev => ({ ...prev, email: user.email! }));
          }
          return; // Allow onboarding to continue
        }

        // Use the retry profile for checks
        if (retryProfile.onboarding_completed) {
          if (retryProfile.role === "teacher") {
            navigate(getPaymentReturnUrl() || "/teacher/pending-approval", { replace: true });
          } else {
            navigate(postAuthDestination({ role: "student", onboarding_completed: true }), { replace: true });
          }
          return;
        }

        if (retryProfile.role === "student") {
          navigate(authContinuationUrl("/onboarding"), { replace: true });
          return;
        }

        // Pre-fill email if available
        if (user.email) {
          setFormData(prev => ({ ...prev, email: user.email! }));
        }
        return;
      }

      // If already completed onboarding, redirect appropriately
      if (profile.onboarding_completed) {
        if (profile.role === "teacher") {
          navigate(getPaymentReturnUrl() || "/teacher/pending-approval", { replace: true });
        } else {
          navigate(postAuthDestination({ role: "student", onboarding_completed: true }), { replace: true });
        }
        return;
      }

      // If student trying to access teacher onboarding, redirect to student onboarding
      if (profile.role === "student") {
        navigate(authContinuationUrl("/onboarding"), { replace: true });
        return;
      }
    } catch (error) {
      console.error("Error checking user auth:", error);
      // Allow onboarding to continue even if there's an error
    }

    // Pre-fill email if available
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.email) {
      setFormData(prev => ({ ...prev, email: user.email! }));
    }

    // Pre-fill name if available from metadata
    if (user?.user_metadata?.full_name) {
      const nameParts = user.user_metadata.full_name.split(' ');
      setFormData(prev => ({
        ...prev,
        firstName: nameParts[0] || "",
        lastName: nameParts.slice(1).join(' ') || "",
      }));
    }
  };

  const handleComplete = async () => {
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.telephone || !formData.avatar) {
      toast.error("Please fill in all fields and select an avatar");
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        toast.error("User not authenticated");
        navigate(authContinuationUrl("/auth"));
        return;
      }

      // Update user profile with onboarding data
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          avatar_url: formData.avatar,
          phone: formData.telephone,
          onboarding_completed: true,
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      await refreshProfile();

      // Verify the update was successful
      const { data: profile, error: fetchError } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("id", user.id)
        .single();

      if (fetchError) throw fetchError;

      if (!profile?.onboarding_completed) {
        throw new Error("Onboarding update failed");
      }

      toast.success("Profile setup completed! Your account is pending admin approval.");
      navigate(getPaymentReturnUrl() || "/teacher/pending-approval", { replace: true });
    } catch (error: any) {
      console.error("Error completing onboarding:", error);
      toast.error("Failed to complete profile setup. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const update = (patch: Partial<typeof formData>) => setFormData((current) => ({ ...current, ...patch }));

  return (
    <OnboardingLayout
      steps={[{ title: "Your profile", detail: "Name, contact and avatar" }]}
      current={1}
      title="Set up your teacher profile"
      lead="Students see your name and avatar. An admin then reviews your application."
    >
      <form onSubmit={(event) => { event.preventDefault(); handleComplete(); }} className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First name" htmlFor="firstName" required>
            <Input id="firstName" autoComplete="given-name" className="h-11" value={formData.firstName} onChange={(event) => update({ firstName: event.target.value })} />
          </Field>
          <Field label="Last name" htmlFor="lastName" required>
            <Input id="lastName" autoComplete="family-name" className="h-11" value={formData.lastName} onChange={(event) => update({ lastName: event.target.value })} />
          </Field>
          <Field label="Email" htmlFor="email" required>
            <Input id="email" type="email" autoComplete="email" className="h-11" value={formData.email} onChange={(event) => update({ email: event.target.value })} />
          </Field>
          <Field label="Phone number" htmlFor="telephone" required>
            <Input id="telephone" type="tel" autoComplete="tel" placeholder="+250 788 123 456" className="h-11" value={formData.telephone} onChange={(event) => update({ telephone: event.target.value })} />
          </Field>
        </div>
        <AvatarPicker value={formData.avatar} onChange={(avatar) => update({ avatar })} />
        <div className="border-t pt-6">
          <Button type="submit" size="lg" disabled={loading}>{loading ? "Saving..." : "Send for review"}</Button>
        </div>
      </form>
    </OnboardingLayout>
  );
};

export default TeacherOnboarding;
