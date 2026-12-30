const audiences = [
  { title: "Professionals", description: "Upskill to advance your career or move into a data role." },
  { title: "Master's students", description: "Gain the practical skills your academic research needs." },
  { title: "NGO staff", description: "Strengthen your M&E systems and reporting." },
  { title: "Consultants", description: "Bring your clients answers backed by data." },
];

export const TargetAudienceSection = () => (
  <section className="py-20 lg:py-28">
    <div className="page-x grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <h2 className="text-heading max-w-sm">Who learns at DATA+</h2>
      <dl className="grid overflow-hidden rounded-xl border bg-border [gap:1px] sm:grid-cols-2">
        {audiences.map((audience) => (
          <div key={audience.title} className="bg-card p-6 sm:p-8">
            <dt className="font-display text-xl font-semibold tracking-[-0.02em] text-forest">{audience.title}</dt>
            <dd className="mt-2 text-[0.9375rem] leading-7 text-slate-green">{audience.description}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);
