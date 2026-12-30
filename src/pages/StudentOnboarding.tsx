import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAppAuth } from "@/contexts/AuthContext";
import { authContinuationUrl, postAuthDestination } from "@/lib/coursePaymentReturn";
import { OnboardingLayout } from "@/components/auth/OnboardingLayout";
import { AvatarPicker } from "@/components/auth/AvatarPicker";
import { Field } from "@/components/shell/page";
import { Checkbox } from "@/components/ui/checkbox";


const StudentOnboarding = () => {
  const navigate = useNavigate();
  const { refreshProfile } = useAppAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    telephone: "",
    avatar: "",
    organizationName: "",
    industry: "",
    role: "",
    interests: [] as string[],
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
          return; // Allow onboarding to continue
        }

        // Use the retry profile for checks
        if (retryProfile.onboarding_completed) {
          navigate(postAuthDestination(retryProfile), { replace: true });
          return;
        }

        if (retryProfile.role === "teacher") {
          navigate(authContinuationUrl("/teacher/onboarding"), { replace: true });
          return;
        }
        return;
      }

      // If already completed onboarding, redirect to dashboard
      if (profile.onboarding_completed) {
        navigate(postAuthDestination(profile), { replace: true });
        return;
      }

      // If teacher trying to access student onboarding, redirect to teacher onboarding
      if (profile.role === "teacher") {
        navigate(authContinuationUrl("/teacher/onboarding"), { replace: true });
        return;
      }
    } catch (error) {
      console.error("Error checking user auth:", error);
      // Allow onboarding to continue even if there's an error
    }
  };

  const industries = [
    "Technology",
    "Healthcare",
    "Finance",
    "Education",
    "Manufacturing",
    "Retail",
    "Agriculture",
    "Government",
    "Non-profit",
    "Other",
  ];

  const interestOptions = [
    "Data Analyst",
    "AI",
    "Programming",
    "Marketing",
    "Accounting",
    "Startup Courses",
    "Tax",
    "Product Management",
    "Business Management",
  ];

  const handleNext = () => {
    if (currentStep === 1) {
      if (!formData.firstName || !formData.lastName || !formData.telephone || !formData.avatar) {
        toast.error("Please fill in all fields and select an avatar");
        return;
      }
    } else if (currentStep === 2) {
      if (!formData.organizationName || !formData.industry || !formData.role) {
        toast.error("Please fill in all fields");
        return;
      }
    }

    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    if (formData.interests.length === 0) {
      toast.error("Please select at least one interest");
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
          avatar_url: formData.avatar,
          phone: formData.telephone,
          organization: formData.organizationName,
          industry: formData.industry,
          job_role: formData.role,
          interests: formData.interests,
          onboarding_completed: true,
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      await refreshProfile();

      // Verify the update was successful
      const { data: profile, error: fetchError } = await supabase
        .from("profiles")
        .select("role, onboarding_completed")
        .eq("id", user.id)
        .single();

      if (fetchError) throw fetchError;

      if (!profile?.onboarding_completed) {
        throw new Error("Onboarding update failed");
      }

      toast.success("Onboarding completed successfully!");

      navigate(postAuthDestination(profile), { replace: true });
    } catch (error: any) {
      console.error("Error completing onboarding:", error);
      toast.error("Failed to complete onboarding. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const toggleInterest = (interest: string) => {
    setFormData((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((i) => i !== interest)
        : [...prev.interests, interest],
    }));
  };

  const update = (patch: Partial<typeof formData>) => setFormData((current) => ({ ...current, ...patch }));

  const step = steps[currentStep - 1];

  return (
    <OnboardingLayout steps={steps} current={currentStep} title={step.title} lead={step.lead}>
      <form onSubmit={(event) => { event.preventDefault(); handleNext(); }} className="space-y-6">
        {currentStep === 1 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="First name" htmlFor="firstName" required>
                <Input id="firstName" autoComplete="given-name" className="h-11" value={formData.firstName} onChange={(event) => update({ firstName: event.target.value })} />
              </Field>
              <Field label="Last name" htmlFor="lastName" required>
                <Input id="lastName" autoComplete="family-name" className="h-11" value={formData.lastName} onChange={(event) => update({ lastName: event.target.value })} />
              </Field>
            </div>
            <Field label="Phone number" htmlFor="telephone" required>
              <Input id="telephone" type="tel" autoComplete="tel" placeholder="+250 788 123 456" className="h-11" value={formData.telephone} onChange={(event) => update({ telephone: event.target.value })} />
            </Field>
            <AvatarPicker value={formData.avatar} onChange={(avatar) => update({ avatar })} />
          </>
        )}

        {currentStep === 2 && (
          <>
            <Field label="Organisation" htmlFor="organizationName" required>
              <Input id="organizationName" autoComplete="organization" className="h-11" value={formData.organizationName} onChange={(event) => update({ organizationName: event.target.value })} />
            </Field>
            <Field label="Industry" htmlFor="industry" required>
              <Select value={formData.industry} onValueChange={(industry) => update({ industry })}>
                <SelectTrigger id="industry" className="h-11"><SelectValue placeholder="Choose an industry" /></SelectTrigger>
                <SelectContent>{industries.map((industry) => <SelectItem key={industry} value={industry}>{industry}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Your role" htmlFor="role" required>
              <Input id="role" placeholder="e.g. Student, analyst, manager" className="h-11" value={formData.role} onChange={(event) => update({ role: event.target.value })} />
            </Field>
          </>
        )}

        {currentStep === 3 && (
          <fieldset>
            <legend className="sr-only">Interests</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {interestOptions.map((interest) => (
                <label key={interest} className="flex cursor-pointer items-center gap-3 rounded-lg border border-input bg-card px-4 py-3.5 transition-colors hover:border-eucalyptus has-[[data-state=checked]]:border-forest has-[[data-state=checked]]:bg-leaf/60">
                  <Checkbox checked={formData.interests.includes(interest)} onCheckedChange={() => toggleInterest(interest)} />
                  <span className="text-sm font-semibold text-forest">{interest}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="flex gap-3 border-t pt-6">
          {currentStep > 1 && <Button type="button" size="lg" variant="outline" onClick={handleBack}>Back</Button>}
          <Button type="submit" size="lg" disabled={loading}>{currentStep < 3 ? "Continue" : loading ? "Saving..." : "Finish setup"}</Button>
        </div>
      </form>
    </OnboardingLayout>
  );
};

const steps = [
  { title: "Your profile", detail: "Name, phone and avatar", lead: "Teachers and classmates see your name and avatar." },
  { title: "Your organisation", detail: "Where you work or study", lead: "It helps teachers choose examples that fit your work." },
  { title: "Your interests", detail: "What you want to learn", lead: "Choose as many as you like." },
];

export default StudentOnboarding;
