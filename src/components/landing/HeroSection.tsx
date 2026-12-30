import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkPhoto } from "@/components/brand/MarkPhoto";

export const HeroSection = ({ onPartner }: { onPartner: () => void }) => (
  <section className="on-forest overflow-hidden bg-forest text-white">
    <div className="page-x grid items-center gap-x-12 gap-y-14 pb-16 pt-10 sm:pt-14 lg:min-h-[min(46rem,calc(100svh-4.5rem))] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:pb-20 lg:pt-8">
      <div className="max-w-2xl">
        <h1 className="text-display text-white lg:!text-[3.75rem] xl:!text-[4.375rem]">
          Build practical data and AI skills for Africa's future
        </h1>
        <p className="mt-6 max-w-lg text-lg leading-8 text-white/80">
          Expert-led cohorts in data science, AI, monitoring and evaluation, and project management. You finish with a
          real-world capstone project and a certificate anyone can verify.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" variant="accent" className="h-14 px-7 text-base">
            <Link to="/courses">
              Explore courses
              <ArrowRight />
            </Link>
          </Button>
          <Button type="button" size="lg" variant="onForest" className="h-14 px-7 text-base" onClick={onPartner}>
            Partner with us
          </Button>
        </div>
      </div>

      <MarkPhoto
        src="/images/photos/learner-laptop.webp"
        width={842}
        height={1080}
        scale={1.215}
        x={205}
        y={-400}
        title="A professional smiling at their laptop during a DATA+ training"
        className="mx-auto max-w-md lg:mr-0 lg:max-w-[34rem]"
      />
    </div>
  </section>
);
