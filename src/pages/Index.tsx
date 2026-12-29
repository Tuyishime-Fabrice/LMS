import { useState } from "react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { HeroSection } from "@/components/landing/HeroSection";
import { PartnersSection } from "@/components/landing/PartnersSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { CoursesPreviewSection } from "@/components/landing/CoursesPreviewSection";
import { LearningModelSection } from "@/components/landing/LearningModelSection";
import { CapstoneFrameworkSection } from "@/components/landing/CapstoneFrameworkSection";
import { TargetAudienceSection } from "@/components/landing/TargetAudienceSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import { FinalCTASection, OrganisationsSection } from "@/components/landing/ClosingSections";
import { PartnerDialog } from "@/components/landing/PartnerDialog";

const Index = () => {
  const [partnerOpen, setPartnerOpen] = useState(false);
  const openPartner = () => setPartnerOpen(true);

  return (
    <SiteLayout overForest>
      <HeroSection onPartner={openPartner} />
      <PartnersSection />
      <FeaturesSection />
      <CoursesPreviewSection />
      <LearningModelSection />
      <CapstoneFrameworkSection />
      <TargetAudienceSection />
      <TestimonialsSection />
      <OrganisationsSection onPartner={openPartner} />
      <FinalCTASection />
      <PartnerDialog open={partnerOpen} onOpenChange={setPartnerOpen} />
    </SiteLayout>
  );
};

export default Index;
