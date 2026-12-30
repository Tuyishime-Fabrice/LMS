import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { Brand } from "@/components/shell/Brand";
import { cn } from "@/lib/utils";

export type OnboardingStep = { title: string; detail: string };

/** Setup after sign-up. The steps stay in view: a rail on desktop, a bar on phones. */
export function OnboardingLayout({ steps, current, title, lead, children }: {
  steps: OnboardingStep[]; current: number; title: string; lead: string; children: ReactNode;
}) {
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[21rem_minmax(0,1fr)]">
      <aside className="on-forest bg-forest px-5 py-5 text-white sm:px-10 lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:px-9 lg:py-9">
        <Brand tone="reversed" />
        {steps.length > 1 && (
          <div className="mt-5 flex gap-1.5 lg:hidden" role="img" aria-label={`Step ${current} of ${steps.length}`}>
            {steps.map((step, index) => <span key={step.title} className={cn("h-1 flex-1 rounded-full", index < current ? "bg-lime" : "bg-white/20")} />)}
          </div>
        )}
        <ol className="mt-16 hidden lg:block">
          {steps.map((step, index) => {
            const done = index + 1 < current;
            const active = index + 1 === current;
            return (
              <li key={step.title} aria-current={active ? "step" : undefined} className="relative flex gap-4 pb-9 last:pb-0">
                {index < steps.length - 1 && <span aria-hidden className={cn("absolute left-4 top-9 h-[calc(100%-2.5rem)] w-px", done ? "bg-lime" : "bg-white/20")} />}
                <span className={cn(
                  "tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold",
                  active ? "bg-lime text-forest" : done ? "bg-white/10 text-lime" : "border border-white/25 text-white/70",
                )}>
                  {done ? <Check className="h-4 w-4" aria-hidden /> : index + 1}
                </span>
                <span className="pt-1">
                  <span className={cn("block text-sm font-semibold leading-6", !active && !done && "text-white/75")}>{step.title}</span>
                  <span className="block text-sm leading-6 text-white/70">{step.detail}</span>
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-auto hidden text-sm text-white/60 lg:block">© {new Date().getFullYear()} DATA+ Academy</p>
      </aside>

      <main className="flex px-5 py-10 sm:px-10 lg:items-center lg:py-14">
        <div className="mx-auto w-full max-w-xl">
          {steps.length > 1 && <p className="mb-2 text-sm font-semibold text-muted-foreground">Step {current} of {steps.length}</p>}
          <h1 className="text-heading">{title}</h1>
          <p className="mt-2.5 text-base leading-7 text-muted-foreground">{lead}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
