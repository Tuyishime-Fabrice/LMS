import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Training and research for organisations. */
export const OrganisationsSection = ({ onPartner }: { onPartner: () => void }) => (
  <section className="bg-card py-20 lg:py-28">
    <div className="page-x">
      <h2 className="text-heading max-w-2xl">For organisations building their own data capacity</h2>
      <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex flex-col items-start rounded-xl bg-sage p-7 sm:p-10">
          <h3 className="font-display text-2xl font-semibold tracking-[-0.025em] text-forest sm:text-[1.75rem]">Train your team</h3>
          <p className="mb-9 mt-3 max-w-md text-base leading-7 text-forest-deep/85">
            Tailored corporate training programmes for organisations that want data skills in-house.
          </p>
          <Button type="button" size="lg" className="mt-auto" onClick={onPartner}>
            Partner with DATA+
          </Button>
        </div>
        <div className="flex flex-col items-start rounded-xl border bg-background p-7 sm:p-10">
          <h3 className="font-display text-2xl font-semibold tracking-[-0.025em] text-forest sm:text-[1.75rem]">Research services</h3>
          <p className="mb-9 mt-3 max-w-md text-base leading-7 text-slate-green">
            Research consultancy, M&amp;E system design and custom data dashboards.
          </p>
          <Button asChild size="lg" variant="outline" className="mt-auto">
            <Link to="/contact">Talk to our team</Link>
          </Button>
        </div>
      </div>
    </div>
  </section>
);

export const FinalCTASection = () => (
  <section className="overflow-hidden bg-lime">
    <div className="page-x relative py-20 lg:py-28">
      <h2 className="text-display max-w-3xl text-forest sm:!text-[3.75rem]">Ready to start learning?</h2>
      <p className="mt-5 max-w-xl text-lg leading-8 text-forest-deep">
        Join the next cohort of professionals transforming their careers with data.
      </p>
      <div className="mt-9 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg" className="h-14 px-7 text-base">
          <Link to="/signup">
            Join the next cohort
            <ArrowRight />
          </Link>
        </Button>
        <Button asChild size="lg" variant="ghost" className="h-14 border border-forest/30 px-7 text-base hover:border-forest/60">
          <Link to="/courses">Browse courses</Link>
        </Button>
      </div>
      {/* The elbow of the plus, running off the page. */}
      <svg aria-hidden viewBox="0 0 420 420" className="pointer-events-none absolute -bottom-px right-8 hidden h-[88%] w-auto lg:block">
        <path d="M420 0v100H230c-64 0-110 46-110 110v210H20V210C20 88 108 0 230 0Z" className="fill-forest" />
        <path d="M230 210h190v100H230Z" className="fill-eucalyptus" />
      </svg>
    </div>
  </section>
);
