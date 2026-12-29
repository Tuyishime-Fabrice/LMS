import { Link } from "react-router-dom";
import { AppShell } from "@/components/shell/AppShell";
import { PageHeader, StatusPill } from "@/components/shell/page";
import { Button } from "@/components/ui/button";

const features = [
  { title: "Premium courses", description: "Access exclusive content" },
  { title: "Priority support", description: "Get help when you need it" },
  { title: "Ad-free experience", description: "Learn without distractions" },
  { title: "Early access", description: "Be first to try new features" },
];

const StudentSubscription = () => (
  <AppShell role="student">
    <PageHeader
      title={<span className="flex flex-wrap items-center gap-3">Premium subscriptions <StatusPill tone="forest">Coming soon</StatusPill></span>}
      description="One subscription for everything at the Academy. We are still building it; courses stay available one by one."
      actions={<Button asChild><Link to="/courses">Explore courses</Link></Button>}
    />
    <dl className="grid overflow-hidden rounded-xl border bg-border [gap:1px] sm:grid-cols-2">
      {features.map((feature) => (
        <div key={feature.title} className="bg-card px-6 py-6">
          <dt className="text-card-title">{feature.title}</dt>
          <dd className="mt-1 text-sm leading-6 text-muted-foreground">{feature.description}</dd>
        </div>
      ))}
    </dl>
  </AppShell>
);

export default StudentSubscription;
