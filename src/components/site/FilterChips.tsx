import { cn } from "@/lib/utils";

/** One-of-many filter shown as a row of chips. Scrolls sideways on phones. */
export function FilterChips({ options, value, onChange, label, className }: {
  options: string[]; value: string; onChange: (value: string) => void; label: string; className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0", className)}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={cn(
            "h-10 shrink-0 rounded-lg border px-4 text-sm font-medium transition-colors",
            option === value ? "border-forest bg-forest text-white" : "border-input bg-card text-slate-green hover:border-eucalyptus hover:text-forest",
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
