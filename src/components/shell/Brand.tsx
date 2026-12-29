import { Logo, LogoMark } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

/**
 * The DATA+ lockup with the Academy descriptor. The descriptor sits outside
 * the logo's clear space, behind a rule, so the logo itself is never altered.
 * `compact` shows the mark alone (collapsed sidebar, small headers).
 */
export function Brand({
  compact = false, tone = "forest", descriptor = true, className,
}: { compact?: boolean; tone?: "forest" | "reversed"; descriptor?: boolean; className?: string }) {
  if (compact) return <LogoMark tone={tone} title="DATA+ Academy" className={cn("h-7", className)} />;
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <Logo tone={tone} title="DATA+ Academy" className="h-7" />
      {descriptor && (
        <span
          aria-hidden
          className={cn(
            "border-l pl-3 text-[0.8125rem] font-medium leading-6 tracking-[-0.005em]",
            tone === "forest" ? "border-input text-slate-green" : "border-white/20 text-sage",
          )}
        >
          Academy
        </span>
      )}
    </span>
  );
}
