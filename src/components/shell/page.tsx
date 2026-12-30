import { format, type Locale } from "date-fns";
import { type InputHTMLAttributes, type ReactNode } from "react";
import { type LucideIcon, RotateCcw, Search } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Title block at the top of a page: what this page is, and its one main action. */
export function PageHeader({
  title, description, actions, className,
}: { title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="text-page-title">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[0.9375rem] leading-6 text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionHeader({ id, title, description, action, className }: { id?: string; title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 id={id} className="text-section-title">{title}</h2>
        {description && <p className="mt-0.5 text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/**
 * A titled white surface. `flush` lets tables and lists run edge to edge.
 */
export function Panel({
  title, description, action, children, flush = false, className, bodyClassName, id,
}: {
  title?: ReactNode; description?: ReactNode; action?: ReactNode; children?: ReactNode;
  flush?: boolean; className?: string; bodyClassName?: string; id?: string;
}) {
  return (
    <section id={id} className={cn("surface overflow-hidden", className)}>
      {(title || action) && (
        <div className={cn("flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between", flush && "border-b pb-4")}>
          <div className="min-w-0">
            {title && <h2 className="text-section-title">{title}</h2>}
            {description && <p className="mt-0.5 text-sm leading-6 text-muted-foreground">{description}</p>}
          </div>
          {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={cn(!flush && "p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export type Stat = {
  label: ReactNode;
  value: ReactNode;
  /** One short line of context under the figure. */
  hint?: ReactNode;
  tone?: "default" | "attention" | "positive" | "negative";
  onClick?: () => void;
};

/**
 * Key figures as one ruled strip rather than a row of separate cards. Figures
 * are quiet by default; only a figure that needs action carries colour.
 */
export function StatStrip({ stats, className, loading = false }: { stats: Stat[]; className?: string; loading?: boolean }) {
  const columns = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" }[stats.length] || "lg:grid-cols-4";
  return (
    <div className={cn("surface mb-7 grid grid-cols-2 overflow-hidden bg-border [gap:1px]", stats.length === 3 && "grid-cols-3", columns, className)}>
      {stats.map((stat, index) => {
        const body = (
          <>
            <span className="block text-[0.8125rem] leading-5 text-muted-foreground">{stat.label}</span>
            <span className={cn(
              "block tabular mt-1.5 font-display text-[1.625rem] font-semibold leading-8 tracking-[-0.025em] text-forest sm:text-[1.875rem] sm:leading-9",
              typeof stat.value === "string" && stat.value.length > 9 && "max-sm:text-xl max-sm:leading-8 lg:text-2xl lg:leading-9 xl:text-[1.875rem]",
              stat.tone === "negative" && "text-destructive-ink",
              stat.tone === "positive" && "text-success",
            )}>
              {loading ? <span className="mt-1 block h-7 w-16 animate-pulse rounded-lg bg-forest/[0.07]" /> : (
                <span className="inline-flex items-center gap-2">
                  {stat.value}
                  {stat.tone === "attention" && <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-lime ring-1 ring-forest/15" />}
                </span>
              )}
            </span>
            {stat.hint && !loading && <span className="mt-1 block truncate text-[0.8125rem] leading-5 text-muted-foreground">{stat.hint}</span>}
          </>
        );
        const cell = cn("min-w-0 bg-card px-4 py-4 text-left sm:px-5 sm:py-5", stats.length % 2 === 1 && stats.length > 3 && index === stats.length - 1 && "max-lg:col-span-2");
        return stat.onClick
          ? <button key={index} type="button" onClick={stat.onClick} className={cn(cell, "transition-colors hover:bg-leaf/50 focus-visible:-outline-offset-2")}>{body}</button>
          : <div key={index} className={cell}>{body}</div>;
      })}
    </div>
  );
}

/** Search and filters above a list or table. */
export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mb-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center", className)}>{children}</div>;
}

export function SearchField({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cn("relative min-w-0 flex-1 sm:min-w-[15rem]", className)}>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input type="search" {...props} aria-label={props["aria-label"] || props.placeholder} className="pl-9" />
    </div>
  );
}

/** An empty screen says what belongs here and offers the next step. */
export function EmptyState({
  icon: Icon, title, description, action, className, bare = false,
}: { icon: LucideIcon; title: string; description?: string; action?: ReactNode; className?: string; bare?: boolean }) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-14 text-center", !bare && "surface", className)}>
      <span className="relative mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-leaf text-forest">
        <Icon className="h-5 w-5" strokeWidth={1.8} />
        <span aria-hidden className="absolute -right-1.5 -top-1.5 h-3 w-1.5 bg-lime" />
      </span>
      <h3 className="text-card-title">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** Something failed to load: say so, and offer a retry. */
export function ErrorState({ title, description, onRetry, retryLabel = "Try again" }: {
  title: string; description?: string; onRetry?: () => void; retryLabel?: string;
}) {
  return (
    <div role="alert" className="flex flex-col gap-4 rounded-xl border border-destructive/30 bg-destructive-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-semibold text-destructive-ink">{title}</p>
        {description && <p className="mt-0.5 text-sm leading-6 text-slate-green">{description}</p>}
      </div>
      {onRetry && (
        <Button type="button" variant="destructiveOutline" size="sm" onClick={onRetry} className="self-start sm:self-auto">
          <RotateCcw />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

/**
 * Progress bar. The fill ends in a separate lime piece, like the plus in the
 * logo, so the point a learner has reached is the brightest thing on the row.
 */
export function ProgressBar({
  value, label, className, tone = "green", size = "md",
}: { value: number; label?: string; className?: string; tone?: "green" | "onForest"; size?: "sm" | "md" }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const complete = clamped === 100;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      aria-label={label}
      className={cn(
        "w-full overflow-hidden rounded-[3px]",
        size === "sm" ? "h-1.5" : "h-2",
        tone === "green" ? "bg-mist" : "bg-white/15",
        className,
      )}
    >
      <div style={{ width: `${clamped}%` }} className="h-full">
        <div className="animate-grow-x flex h-full gap-[2px]">
          <div className={cn("h-full min-w-0 flex-1", tone === "green" ? (complete ? "bg-success" : "bg-forest") : "bg-sage")} />
          {!complete && clamped > 0 && <div className={cn("h-full w-2 shrink-0", tone === "green" ? "bg-[hsl(78_62%_52%)]" : "bg-lime")} />}
        </div>
      </div>
    </div>
  );
}

const pillTones = {
  neutral: "bg-muted text-slate-green",
  green: "bg-success-surface text-success-ink",
  amber: "bg-warning-surface text-warning-ink",
  red: "bg-destructive-surface text-destructive-ink",
  blue: "bg-info-surface text-info-ink",
  forest: "bg-forest text-forest-foreground",
  lime: "bg-lime text-lime-foreground",
} as const;

export type PillTone = keyof typeof pillTones;

/** Small status label. Always text, never colour alone. */
export function StatusPill({ tone = "neutral", icon: Icon, children, className }: {
  tone?: PillTone; icon?: LucideIcon; children: ReactNode; className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium leading-5", pillTones[tone], className)}>
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  );
}

/** Person or course initials on a quiet brand tint. */
export function InitialsAvatar({ name, src, className }: { name?: string | null; src?: string | null; className?: string }) {
  const initials = (name || "?").trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
  return src
    ? <img src={src} alt="" className={cn("h-9 w-9 shrink-0 rounded-full object-cover", className)} />
    : <span aria-hidden className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage/60 text-xs font-semibold text-forest", className)}>{initials}</span>;
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-forest/[0.07]", className)} />;
}

/** Placeholder for a page that is still loading, inside the shell. */
export function PageSkeleton({ stats = true }: { stats?: boolean }) {
  return (
    <div aria-busy="true">
      <SkeletonBlock className="mb-3 h-8 w-56" />
      <SkeletonBlock className="mb-7 h-5 w-80 max-w-full" />
      {stats && <SkeletonBlock className="mb-7 h-28 rounded-xl" />}
      <SkeletonBlock className="h-96 rounded-xl" />
    </div>
  );
}

/** A calendar date as a small tile: month over day. */
export function DateTile({ date, locale, className }: { date: Date; locale?: Locale; className?: string }) {
  return (
    <time dateTime={date.toISOString()} className={cn("flex w-11 shrink-0 flex-col items-center self-start rounded-md bg-sage/40 py-1.5 leading-none", className)}>
      <span className="text-[0.6875rem] font-medium text-slate-green">{format(date, "MMM", { locale })}</span>
      <span className="tabular mt-1 font-display text-lg font-semibold text-forest">{format(date, "d")}</span>
    </time>
  );
}

/** Picture, name and one line of detail. Used in tables and lists. */
export function Person({ name, detail, src, size = "sm" }: { name?: string | null; detail?: ReactNode; src?: string | null; size?: "sm" | "md" }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <InitialsAvatar name={name} src={src} className={size === "md" ? "h-10 w-10" : "h-9 w-9"} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold leading-5 text-forest">{name || "–"}</p>
        {detail && <p className="truncate text-[0.8125rem] leading-5 text-muted-foreground">{detail}</p>}
      </div>
    </div>
  );
}

/** Label, control and help text of one form field. */
export function Field({ label, htmlFor, hint, required = false, className, children }: {
  label: ReactNode; htmlFor?: string; hint?: ReactNode; required?: boolean; className?: string; children: ReactNode;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="text-destructive" aria-hidden> *</span>}
      </Label>
      {children}
      {hint && <p className="text-meta">{hint}</p>}
    </div>
  );
}

/** Number next to a tab label. */
export function TabCount({ children }: { children: ReactNode }) {
  return <span className="tabular rounded-[5px] bg-mist px-1.5 text-xs font-semibold leading-5 text-slate-green">{children}</span>;
}
