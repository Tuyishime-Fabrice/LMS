import { useId } from "react";
import { cn } from "@/lib/utils";
import { MARK_PATH } from "./logoPaths";

/**
 * A photograph seen through the DATA+ mark. `scale`, `x` and `y` place the
 * image in the mark's own coordinates so faces stay clear of the star.
 */
export function MarkPhoto({
  src, width, height, scale, x, y, title, className,
}: { src: string; width: number; height: number; scale: number; x: number; y: number; title: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="205 179 681 732" role="img" aria-label={title} className={cn("h-auto w-full", className)}>
      <defs><clipPath id={`mark-${id}`}><path d={MARK_PATH} /></clipPath></defs>
      <g clipPath={`url(#mark-${id})`}>
        <rect x="205" y="179" width="681" height="732" className="fill-eucalyptus" />
        <image href={src} x={x} y={y} width={width * scale} height={height * scale} preserveAspectRatio="none" />
      </g>
    </svg>
  );
}
