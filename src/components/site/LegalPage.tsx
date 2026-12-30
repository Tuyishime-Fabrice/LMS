import type { ReactNode } from "react";
import { SiteLayout } from "./SiteLayout";

/** Policies and terms: a readable column with a contents list beside it. */
export function LegalPage({ title, updated, contents, children }: {
  title: string; updated: string; contents: { id: string; title: string }[]; children: ReactNode;
}) {
  return (
    <SiteLayout className="bg-card">
      <div className="page-x pb-24 pt-12 sm:pt-16 lg:pt-20">
        <h1 className="text-heading">{title}</h1>
        <p className="mt-3 text-[0.9375rem] text-muted-foreground">Last updated: {updated}</p>
        <div className="mt-10 grid gap-x-16 gap-y-10 border-t pt-10 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <nav aria-label="On this page" className="max-lg:hidden">
            <ul className="sticky top-28 space-y-1 border-l">
              {contents.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm leading-5 text-slate-green transition-colors hover:border-forest hover:text-forest">
                    {item.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="prose-brand max-w-[44rem]">{children}</div>
        </div>
      </div>
    </SiteLayout>
  );
}
