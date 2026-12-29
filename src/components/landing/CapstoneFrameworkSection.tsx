import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const stages = [
  { title: "Problem definition", description: "Frame a clear research question." },
  { title: "Data and evidence", description: "Gather and clean real-world datasets." },
  { title: "Tools and methods", description: "Apply Python, R, Power BI and SQL." },
  { title: "Analysis", description: "Uncover the patterns that matter." },
  { title: "Recommendations", description: "Give stakeholders a strategy they can act on." },
];

export const CapstoneFrameworkSection = () => (
  <section className="bg-card py-20 lg:py-28">
    <div className="page-x grid items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <img
        src="/images/photos/certificates.webp"
        alt="Two DATA+ participants holding their professional training folders"
        width={567}
        height={793}
        loading="lazy"
        className="d-frame aspect-[4/4.4] w-full max-w-md object-cover object-top lg:max-w-none"
      />
      <div>
        <h2 className="text-heading">You graduate with a solved problem, not just a certificate</h2>
        <p className="text-lead mt-5 max-w-xl">
          The capstone runs like a real consulting project. Every student completes one, turning raw data into a recommendation.
        </p>
        <ol className="mt-9 border-b">
          {stages.map((stage, index) => (
            <li key={stage.title} className="grid grid-cols-[2.25rem_1fr] items-baseline gap-x-2 border-t py-4 sm:grid-cols-[2.25rem_13rem_1fr]">
              <span className="tabular text-[0.9375rem] font-medium text-muted-foreground">{index + 1}</span>
              <h3 className="font-display text-[1.0625rem] font-semibold text-forest">{stage.title}</h3>
              <p className="col-start-2 text-[0.9375rem] leading-6 text-slate-green sm:col-start-3">{stage.description}</p>
            </li>
          ))}
        </ol>
        <Button asChild size="lg" className="mt-9">
          <Link to="/exhibition">
            See student projects
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </div>
  </section>
);
