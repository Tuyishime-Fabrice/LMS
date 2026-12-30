export type BarItem = { label: string; value: number; display: string };

/** Ranked amounts as thin bars. The figure is always written out beside the name. */
export function BarList({ items }: { items: BarItem[] }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.label}>
          <p className="flex items-baseline justify-between gap-4 text-sm">
            <span className="truncate text-slate-green">{item.label}</span>
            <span className="tabular shrink-0 font-semibold text-forest">{item.display}</span>
          </p>
          <div aria-hidden className="mt-1.5 h-2">
            <div className="h-full min-w-1 rounded-r bg-eucalyptus" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
