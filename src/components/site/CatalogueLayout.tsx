import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { PageHeader } from "@/components/shell/page";
import { useAppAuth } from "@/contexts/AuthContext";
import { PageIntro, SiteLayout } from "./SiteLayout";

/**
 * Catalogue pages belong to both halves of the product: a signed-in learner
 * keeps their sidebar, everyone else sees the public site.
 */
export function CatalogueLayout({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  const { user, profile } = useAppAuth();
  if (user && profile?.role === "student") {
    return (
      <AppShell role="student">
        <PageHeader title={title} description={description} />
        {children}
      </AppShell>
    );
  }
  return (
    <SiteLayout>
      <PageIntro title={title} description={description} />
      <div className="page-x pb-24">{children}</div>
    </SiteLayout>
  );
}
