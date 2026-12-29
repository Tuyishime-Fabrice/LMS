const reasons = [
  {
    title: "Tools before theory",
    body: "You spend 80% of your time in Python, R, Power BI and SQL, solving real problems from day one.",
  },
  {
    title: "Built for Africa's context",
    body: "Gather quality data where resources are limited, and turn it into insight that shapes policy.",
  },
  {
    title: "Mentors who do the work",
    body: "Learn directly from seniors who lead data teams at NGOs and technology firms.",
  },
  {
    title: "Fits around a job",
    body: "In-person workshops for the deep dives, flexible online learning for the rest.",
  },
];

const sample = [
  { crop: "Maize", kg: 41200 },
  { crop: "Beans", kg: 33650 },
  { crop: "Coffee", kg: 21900 },
  { crop: "Tea", kg: 14300 },
  { crop: "Sorghum", kg: 8700 },
];

const K = ({ children }: { children: string }) => <span className="text-lime">{children}</span>;

/** A small worked example: the query a learner writes and the chart it gives back. */
const Exercise = () => (
  <figure className="on-forest overflow-hidden rounded-2xl bg-forest-deep text-white">
    <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-white/10 px-5 py-4 text-sm sm:px-7">
      <span className="font-semibold">Which crops sold most this season?</span>
      <span className="text-white/60">Example exercise, sample data</span>
    </figcaption>
    <div className="grid md:grid-cols-[1fr_1fr]">
      <pre className="overflow-x-auto px-5 py-6 font-mono text-[0.8125rem] leading-7 text-white/85 sm:px-7 md:border-r md:border-white/10">
        <code>
          <K>SELECT</K> crop,{"\n"}
          {"       "}<K>SUM</K>(kg_sold) <K>AS</K> total_kg{"\n"}
          <K>FROM</K> cooperative_sales{"\n"}
          <K>WHERE</K> season = <span className="text-sage">'2026A'</span>{"\n"}
          <K>GROUP BY</K> crop{"\n"}
          <K>ORDER BY</K> total_kg <K>DESC</K>;
        </code>
      </pre>
      <dl className="space-y-3.5 border-t border-white/10 px-5 py-6 sm:px-7 md:border-t-0">
        {sample.map((row, index) => (
          <div key={row.crop} className="grid grid-cols-[4.25rem_1fr] items-center gap-3 text-[0.8125rem] leading-5">
            <dt className="text-white/75">{row.crop}</dt>
            <dd className="flex items-center gap-2.5">
              <span aria-hidden className={index === 0 ? "h-5 bg-lime" : "h-5 bg-eucalyptus"} style={{ width: `${(row.kg / sample[0].kg) * 68}%` }} />
              <span className="tabular text-white/85">{row.kg.toLocaleString("en-US")}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  </figure>
);

export const FeaturesSection = () => (
  <section className="bg-card py-20 lg:py-28">
    <div className="page-x">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
        <div>
          <h2 className="text-heading">A curriculum for the reality of Africa's digital economy</h2>
          <p className="text-lead mt-5">
            Less theory, more practice. You query, clean and chart your way to an answer, then explain what it means to
            the people who need it.
          </p>
        </div>
        <Exercise />
      </div>

      <dl className="mt-16 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
        {reasons.map((reason) => (
          <div key={reason.title} className="border-t-2 border-forest pt-5">
            <dt className="font-display text-lg font-semibold tracking-[-0.015em] text-forest">{reason.title}</dt>
            <dd className="mt-2 text-[0.9375rem] leading-7 text-slate-green">{reason.body}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);
