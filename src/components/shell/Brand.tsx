import { cn } from "@/lib/utils";

/**
 * The official DATA+ logo: the D with the plus cut out of it, and "DATA +".
 * Vector files traced from the artwork DATA+ supplied (assets-src/brand/dataplus-logo-green.png);
 * see DESIGN_SYSTEM.md. `compact` shows the D alone; `tone="light"` is for dark green surfaces.
 */
export function Brand({ compact = false, tone = "dark", className }: { compact?: boolean; tone?: "dark" | "light"; className?: string }) {
  const light = tone === "light";
  if (compact) {
    return (
      <span className={cn("flex items-center", className)}>
        <img
          src={light ? "/brand/dataplus-mark-light.svg" : "/brand/dataplus-mark.svg"}
          alt="DATA+ Academy"
          width={30}
          height={32}
          className="h-8 w-auto shrink-0"
        />
      </span>
    );
  }
  return (
    <span className={cn("flex items-center", className)}>
      <img
        src={light ? "/brand/dataplus-logo-light.svg" : "/brand/dataplus-logo.svg"}
        alt="DATA+ Academy"
        width={98}
        height={36}
        className="h-9 w-auto shrink-0"
      />
    </span>
  );
}
