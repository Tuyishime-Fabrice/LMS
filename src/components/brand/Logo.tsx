import { useId } from "react";
import { cn } from "@/lib/utils";
import { MARK_PATH, PLUS_ELBOW, PLUS_LEFT, PLUS_TOP, WORD_PATHS } from "./logoPaths";

type LogoTone = "forest" | "reversed";

/** The D mark on its own. Forest on light surfaces, lime on forest. */
export function LogoMark({ tone = "forest", className, title }: { tone?: LogoTone; className?: string; title?: string }) {
  return (
    <svg
      viewBox="205 179 681 732"
      className={cn("h-8 w-auto shrink-0", tone === "forest" ? "fill-forest" : "fill-lime", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d={MARK_PATH} />
    </svg>
  );
}

/** Full DATA+ lockup: mark and wordmark, spaced as in the brand artwork. */
export function Logo({ tone = "forest", className, title = "DATA+" }: { tone?: LogoTone; className?: string; title?: string }) {
  const id = useId();
  const word = tone === "forest" ? "fill-forest" : "fill-white";
  return (
    <svg viewBox="130 442 832 208" className={cn("h-8 w-auto shrink-0", className)} role="img" aria-labelledby={id}>
      <title id={id}>{title}</title>
      <g transform="translate(73.4 392.7) scale(0.2805)" className={tone === "forest" ? "fill-forest" : "fill-lime"}>
        <path d={MARK_PATH} />
      </g>
      <g transform="translate(317.8 176.7) scale(0.6774)">
        <g className={word} fillRule="evenodd">
          {WORD_PATHS.map((d) => <path key={d} d={d} />)}
          <path d={PLUS_ELBOW} />
        </g>
        <path d={PLUS_TOP} className="fill-lime" />
        <path d={PLUS_LEFT} className="fill-eucalyptus" />
      </g>
    </svg>
  );
}

/** The plus alone, used as a quiet brand detail and as the loading mark. */
export function PlusMark({ tone = "forest", animated = false, className }: { tone?: LogoTone; animated?: boolean; className?: string }) {
  const piece = (index: number) => (animated ? { className: "animate-plus-piece", style: { animationDelay: `${index * 160}ms` } } : {});
  return (
    <svg viewBox="762 453 186 184" className={cn("h-8 w-auto shrink-0", className)} aria-hidden>
      <g className="fill-eucalyptus"><path d={PLUS_LEFT} {...piece(0)} /></g>
      <g className="fill-lime"><path d={PLUS_TOP} {...piece(1)} /></g>
      <g className={tone === "forest" ? "fill-forest" : "fill-white"}><path d={PLUS_ELBOW} {...piece(2)} /></g>
    </svg>
  );
}
