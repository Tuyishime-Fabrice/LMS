import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";

const facts = [
  { value: "2021", label: "Year founded" },
  { value: "1,000+", label: "Individuals empowered" },
  { value: "500+", label: "Professionals trained" },
];

const About = () => (
  <SiteLayout>
    <section className="page-x grid items-center gap-x-16 gap-y-12 pb-20 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:pb-28 lg:pt-20">
      <div>
        <h1 className="text-display text-forest !text-[2.5rem] sm:!text-[3.75rem]">Closing the data skills gap in East Africa</h1>
        <p className="text-lead mt-6 max-w-xl">
          DATA+ Rwanda was founded in 2021 to bridge the growing gap in data and digital skills across Rwanda and the East
          African region.
        </p>
      </div>
      <img
        src="/images/photos/pair-learning.webp"
        alt="Two learners working through a problem together, one in a DATA+ shirt"
        width={567}
        height={546}
        className="d-frame aspect-[1/1.02] w-full max-w-md object-cover lg:max-w-none"
      />
    </section>

    <section className="on-forest bg-forest text-white">
      <dl className="page-x grid gap-y-10 py-14 sm:grid-cols-3 sm:gap-y-0 lg:py-20">
        {facts.map((fact) => (
          <div key={fact.label} className="flex flex-col-reverse border-white/15 sm:border-l sm:pl-8 sm:first:border-l-0 sm:first:pl-0">
            <dt className="mt-2 text-base text-white/75">{fact.label}</dt>
            <dd className="tabular font-display text-5xl font-semibold tracking-[-0.04em] lg:text-6xl">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </section>

    <section className="bg-card py-20 lg:py-28">
      <div className="page-x grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <h2 className="text-heading">Training, research and tools under one roof</h2>
        <div className="max-w-2xl space-y-6 text-lg leading-8 text-slate-green">
          <p>
            Through tailored training, research consultancy and tech-driven solutions, we have empowered nearly 1,000
            individuals, including over 500 professionals across sectors like health, agriculture, education and business,
            with practical skills in data analytics and emerging technologies.
          </p>
          <p>
            Today, our alumni work with leading national and international institutions, driving data-informed decisions
            and supporting Rwanda's vision of becoming a knowledge-based and innovation-led economy.
          </p>
        </div>
      </div>
    </section>

    <section className="bg-lime">
      <div className="page-x flex flex-col gap-8 py-16 lg:flex-row lg:items-center lg:justify-between lg:py-20">
        <h2 className="text-heading max-w-xl">Join a community that puts data to work</h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg"><Link to="/signup">Create an account<ArrowRight /></Link></Button>
          <Button asChild size="lg" variant="ghost" className="border border-forest/30 hover:border-forest/60"><Link to="/courses">Browse courses</Link></Button>
        </div>
      </div>
    </section>
  </SiteLayout>
);

export default About;
