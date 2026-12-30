const partners = [
  { name: "National Institute of Statistics of Rwanda", logo: "/images/partners/nisr.webp", height: "h-11 sm:h-14" },
  { name: "DAI", logo: "/images/partners/dai.webp", height: "h-10 sm:h-[3.25rem]" },
  { name: "Mazima Research & Training", logo: "/images/partners/mazima.webp", height: "h-9 sm:h-12" },
  { name: "High Lands Centre of Leadership for Development", logo: "/images/partners/l4d.webp", height: "h-7 sm:h-10" },
];

export const PartnersSection = () => (
  <section aria-labelledby="partners-title" className="border-b bg-card">
    <div className="page-x flex flex-col gap-8 py-10 lg:flex-row lg:items-center lg:gap-14 lg:py-12">
      <h2 id="partners-title" className="shrink-0 text-[0.9375rem] font-medium leading-6 text-muted-foreground lg:max-w-[9rem]">
        Trusted by leading institutions
      </h2>
      <ul className="grid flex-1 grid-cols-2 items-center gap-x-8 gap-y-8 lg:flex lg:justify-between">
        {partners.map((partner) => (
          <li key={partner.name}>
            <img src={partner.logo} alt={partner.name} loading="lazy" className={`${partner.height} w-auto max-w-full object-contain`} />
          </li>
        ))}
      </ul>
    </div>
  </section>
);
