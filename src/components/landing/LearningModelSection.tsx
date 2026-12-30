import { cn } from "@/lib/utils";

const steps = [
  { title: "Enrol", description: "Sign up and join a cohort that fits your schedule.", tone: "bg-eucalyptus text-forest-deep", arm: "border-eucalyptus" },
  { title: "Attend sessions", description: "Join live, expert-led classes and workshops.", tone: "bg-sage text-forest", arm: "border-sage" },
  { title: "Build your capstone", description: "Apply your skills to solve a real-world problem.", tone: "bg-white text-forest", arm: "border-white" },
  { title: "Get certified", description: "Leave with a certificate and a portfolio piece to show.", tone: "bg-lime text-forest", arm: "" },
];

/**
 * Four steps joined by the curved elbow of the DATA+ plus, each one starting
 * where the last one lands.
 */
export const LearningModelSection = () => (
  <section id="how-it-works" className="on-forest scroll-mt-16 bg-forest py-20 text-white lg:py-28">
    <div className="page-x">
      <div className="lg:flex lg:items-end lg:justify-between">
        <h2 className="text-heading max-w-xl !text-white">From first session to certificate in four steps</h2>
      </div>

      <ol className="mt-12 grid gap-0 lg:mt-14 lg:grid-cols-4">
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          return (
            <li
              key={step.title}
              className="relative flex gap-5 pb-10 last:pb-0 lg:block lg:pb-0 lg:[margin-top:var(--drop)]"
              style={{ "--drop": `${index * 4.75}rem` } as React.CSSProperties}
            >
              {!last && (
                <>
                  <span aria-hidden className={cn("absolute bottom-0 left-[1.3125rem] top-12 border-l-[6px] lg:hidden", step.arm)} />
                  <span
                    aria-hidden
                    className={cn("absolute left-12 right-[-1.875rem] top-[1.125rem] hidden h-[4.75rem] rounded-tr-[2rem] border-r-[12px] border-t-[12px] lg:block", step.arm)}
                  />
                </>
              )}
              <span className={cn("relative flex h-12 w-12 shrink-0 items-center justify-center font-display text-lg font-semibold", step.tone)}>
                {index + 1}
              </span>
              <div className="lg:mt-6 lg:max-w-[14rem]">
                <h3 className="font-display text-xl font-semibold tracking-[-0.02em]">{step.title}</h3>
                <p className="mt-1.5 text-[0.9375rem] leading-7 text-white/80">{step.description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  </section>
);
